"""
Smart Energy Monitor — Data Simulator
======================================
Generates synthetic sensor readings that mimic real ESP32 hardware:
  - ZMPT101B voltage sensor
  - ACS712 current sensor
  - PIR motion sensor (occupancy)

Pushes readings to Firebase Realtime Database every 5 seconds.
When Firebase is not configured, saves to local CSV for ML training.

Usage:
    python simulate_data.py --mode firebase
    python simulate_data.py --mode csv --rows 5000
"""

import argparse
import json
import math
import os
import random
import time
import csv
from datetime import datetime

# ── Appliance power signatures ──────────────────────────────────────────────
APPLIANCES = {
    'fan_high':  {'power': (55, 70),   'voltage': (218, 222), 'label': 'Fan (High)',  'dev': 'fan'},
    'fan_low':   {'power': (30, 45),   'voltage': (219, 221), 'label': 'Fan (Low)',   'dev': 'fan'},
    'light_led': {'power': (8, 12),    'voltage': (220, 222), 'label': 'Light (LED)', 'dev': 'light'},
    'light_cfl': {'power': (22, 28),   'voltage': (219, 221), 'label': 'Light (CFL)', 'dev': 'light'},
    'tv':        {'power': (80, 120),  'voltage': (218, 223), 'label': 'TV',          'dev': 'tv'},
    'ac':        {'power': (900, 1500),'voltage': (215, 225), 'label': 'AC',          'dev': 'ac'},
    'idle':      {'power': (2, 5),     'voltage': (220, 222), 'label': 'Idle',        'dev': 'idle'},
}

KEYS = list(APPLIANCES.keys())


def noise(val, pct=0.03):
    return val * (1 + (random.random() - 0.5) * 2 * pct)


def generate_reading(appliance_key=None, occupancy=None):
    if appliance_key is None:
        appliance_key = random.choice(KEYS)
    if occupancy is None:
        occupancy = random.random() > 0.3  # 70% occupied

    profile = APPLIANCES[appliance_key]
    voltage = noise(random.uniform(*profile['voltage']))
    power   = noise(random.uniform(*profile['power']))
    current = power / voltage
    energy  = (power / 1000) * (5 / 3600)  # 5-second window in kWh
    pf      = random.uniform(0.85, 0.99)

    return {
        'timestamp':       int(time.time() * 1000),
        'voltage':         round(voltage, 2),
        'current':         round(current, 4),
        'power':           round(power, 2),
        'energy_kwh':      round(energy, 6),
        'power_factor':    round(pf, 3),
        'occupancy':       occupancy,
        'appliance_label': profile['label'],
        'device_label':    profile['dev'],
        'appliance_key':   appliance_key,
    }


# ── Firebase push mode ───────────────────────────────────────────────────────
def run_firebase_mode():
    try:
        import firebase_admin
        from firebase_admin import credentials, db
    except ImportError:
        print("[!] firebase-admin not installed. Run: pip install firebase-admin")
        return

    cred_path = os.environ.get('FIREBASE_CRED', 'serviceAccountKey.json')
    db_url    = os.environ.get('FIREBASE_DB_URL', 'https://YOUR_PROJECT-default-rtdb.firebaseio.com')

    if not os.path.exists(cred_path):
        print(f"[!] Firebase credentials not found: {cred_path}")
        print("    Download from Firebase Console → Project Settings → Service Accounts")
        print("    Set env var: FIREBASE_CRED=path/to/serviceAccountKey.json")
        return

    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred, {'databaseURL': db_url})
    readings_ref = db.reference('energy_data')
    alerts_ref   = db.reference('alerts')

    print("[✓] Firebase connected. Streaming sensor data...")
    print("    Press Ctrl+C to stop.\n")

    appliance_idx  = 0
    occupancy      = True
    cycle_timer    = 0
    occ_timer      = 0

    try:
        while True:
            # Cycle appliance every ~20 readings
            cycle_timer += 1
            if cycle_timer > 20 + random.randint(0, 10):
                appliance_idx = random.randint(0, len(KEYS) - 1)
                cycle_timer = 0

            # Toggle occupancy every ~40-80 readings
            occ_timer += 1
            if occ_timer > 40 + random.randint(0, 40):
                occupancy = not occupancy
                occ_timer = 0

            reading = generate_reading(KEYS[appliance_idx], occupancy)

            # Push to Firebase
            readings_ref.push(reading)

            # Wastage alert
            if not occupancy and reading['power'] > 10:
                alerts_ref.push({
                    'type': 'warn',
                    'title': 'Energy Wastage Detected',
                    'desc': f"{reading['appliance_label']} ON, room unoccupied. {reading['power']:.1f}W",
                    'timestamp': reading['timestamp'],
                })

            print(f"  [{datetime.now().strftime('%H:%M:%S')}] "
                  f"{reading['appliance_label']:15s} | "
                  f"{reading['voltage']:.1f}V | {reading['current']:.3f}A | "
                  f"{reading['power']:.1f}W | occ={occupancy}")

            time.sleep(5)

    except KeyboardInterrupt:
        print("\n[✓] Simulator stopped.")


# ── CSV generation mode ──────────────────────────────────────────────────────
def run_csv_mode(rows=5000, output='data/training.csv'):
    os.makedirs(os.path.dirname(output), exist_ok=True)
    fieldnames = ['timestamp', 'voltage', 'current', 'power', 'energy_kwh',
                  'power_factor', 'occupancy', 'device_label', 'appliance_label']

    print(f"[•] Generating {rows} synthetic readings → {output}")
    with open(output, 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()

        for i in range(rows):
            r = generate_reading()
            writer.writerow({k: r[k] for k in fieldnames})

    print(f"[✓] Done. {rows} rows written to {output}")


# ── Entry point ──────────────────────────────────────────────────────────────
if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Smart Energy Data Simulator')
    parser.add_argument('--mode', choices=['firebase', 'csv'], default='csv',
                        help='Output mode: firebase (live push) or csv (training data)')
    parser.add_argument('--rows', type=int, default=5000,
                        help='Number of rows to generate in CSV mode')
    parser.add_argument('--output', default='data/training.csv',
                        help='Output CSV path for CSV mode')
    args = parser.parse_args()

    if args.mode == 'firebase':
        run_firebase_mode()
    else:
        run_csv_mode(args.rows, args.output)
