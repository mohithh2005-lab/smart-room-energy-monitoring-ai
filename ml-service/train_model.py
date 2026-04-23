"""
Smart Energy Monitor — NILM Model (Random Forest)
===================================================
Non-Intrusive Load Monitoring using a Random Forest classifier.

Steps:
  1. Generate / load training data  (simulate_data.py --mode csv)
  2. Train the Random Forest model
  3. Evaluate and save model.pkl
  4. Run real-time inference loop (fetches Firebase, predicts, writes back)

Usage:
    # Step 1: Generate training data
    python simulate_data.py --mode csv --rows 10000

    # Step 2: Train model
    python train_model.py --train

    # Step 3: Run inference loop against Firebase
    python train_model.py --infer
"""

import argparse
import json
import os
import time
import warnings
warnings.filterwarnings('ignore')

import numpy as np
import pandas as pd
from joblib import dump, load
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (classification_report, confusion_matrix,
                             accuracy_score)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

DATA_PATH  = 'data/training.csv'
MODEL_PATH = 'model.pkl'
SCALER_PATH = 'scaler.pkl'


# ── Feature Engineering ──────────────────────────────────────────────────────
def engineer_features(df):
    """
    Create domain-specific features for NILM classification.
    These mirror what the ESP32 would compute on-device for a sliding window.
    """
    df = df.copy()

    # Apparent power (VA)
    df['apparent_power'] = df['voltage'] * df['current']

    # Reactive power estimate (using power factor)
    df['reactive_power'] = np.sqrt(
        np.maximum(df['apparent_power']**2 - df['power']**2, 0)
    )

    # Current-to-voltage ratio (characteristic per appliance type)
    df['cv_ratio'] = df['current'] / (df['voltage'] + 1e-6)

    # Power per unit voltage (normalized load)
    df['norm_power'] = df['power'] / (df['voltage'] + 1e-6)

    # Log power (helps with high-variance AC vs LED)
    df['log_power'] = np.log1p(df['power'])

    # Clip power factor
    df['power_factor'] = df['power_factor'].clip(0, 1)

    return df


FEATURE_COLS = [
    'voltage', 'current', 'power', 'energy_kwh', 'power_factor',
    'apparent_power', 'reactive_power', 'cv_ratio', 'norm_power', 'log_power'
]


# ── Training ─────────────────────────────────────────────────────────────────
def train():
    print("[*] Loading training data from", DATA_PATH)

    if not os.path.exists(DATA_PATH):
        print(f"[!] {DATA_PATH} not found. Run: python simulate_data.py --mode csv --rows 10000")
        return

    df = pd.read_csv(DATA_PATH)
    print(f"    {len(df)} rows, {df['device_label'].nunique()} classes")
    print(f"    Class distribution:\n{df['device_label'].value_counts().to_string()}\n")

    df = engineer_features(df)
    X = df[FEATURE_COLS].values
    y = df['device_label'].values

    # Train / test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Normalize
    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train)
    X_test  = scaler.transform(X_test)

    # Train Random Forest
    print("[*] Training Random Forest classifier...")
    clf = RandomForestClassifier(
        n_estimators=200,
        max_depth=None,
        min_samples_split=4,
        min_samples_leaf=2,
        class_weight='balanced',
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)

    # Evaluate
    y_pred = clf.predict(X_test)
    acc    = accuracy_score(y_test, y_pred)
    print(f"\n[OK] Accuracy: {acc * 100:.2f}%\n")
    print("[Classification Report]")
    print(classification_report(y_test, y_pred))

    # Feature importances
    importances = sorted(
        zip(FEATURE_COLS, clf.feature_importances_),
        key=lambda x: x[1], reverse=True
    )
    print("[Feature Importances]")
    for feat, imp in importances:
        bar = '#' * int(imp * 40)
        print(f"  {feat:20s} {bar} {imp:.4f}")

    # Save artifacts
    dump(clf, MODEL_PATH)
    dump(scaler, SCALER_PATH)
    print(f"\n[OK] Model saved to {MODEL_PATH}")
    print(f"[OK] Scaler saved to {SCALER_PATH}")


# ── Single prediction ────────────────────────────────────────────────────────
def predict_single(reading: dict) -> str:
    """Predict appliance label from a single sensor reading dict."""
    clf    = load(MODEL_PATH)
    scaler = load(SCALER_PATH)

    row = pd.DataFrame([reading])
    row = engineer_features(row)

    # Fill missing feature cols with 0
    for col in FEATURE_COLS:
        if col not in row.columns:
            row[col] = 0

    X = scaler.transform(row[FEATURE_COLS].values)
    label = clf.predict(X)[0]
    proba = clf.predict_proba(X)[0].max()
    return label, round(float(proba), 3)


# ── Inference Loop ───────────────────────────────────────────────────────────
def infer():
    try:
        import firebase_admin
        from firebase_admin import credentials, db
    except ImportError:
        print("[!] firebase-admin not installed: pip install firebase-admin")
        return

    if not os.path.exists(MODEL_PATH):
        print("[!] model.pkl not found. Run: python train_model.py --train")
        return

    cred_path = os.environ.get('FIREBASE_CRED', 'serviceAccountKey.json')
    db_url    = os.environ.get('FIREBASE_DB_URL', 'https://YOUR_PROJECT-default-rtdb.firebaseio.com')

    if not os.path.exists(cred_path):
        print(f"[!] Firebase credentials not found: {cred_path}")
        return

    try:
        firebase_admin.get_app()
    except ValueError:
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred, {'databaseURL': db_url})

    readings_ref = db.reference('energy_data')
    print("[OK] Running NILM inference loop. Press Ctrl+C to stop.\n")

    last_key = None
    try:
        while True:
            # Fetch latest reading
            snapshot = readings_ref.order_by_key().limit_to_last(1).get()
            if snapshot:
                key, reading = list(snapshot.items())[0]
                if key != last_key:
                    last_key = key
                    label, confidence = predict_single(reading)

                    # Write prediction back
                    readings_ref.child(key).update({
                        'predicted_label': label,
                        'confidence':      confidence,
                    })

                    print(f"  [{time.strftime('%H:%M:%S')}] "
                          f"P={reading.get('power', 0):.1f}W → "
                          f"predicted={label} (conf={confidence:.2f})")

                    # Auto-relay control: wastage detection
                    if not reading.get('occupancy', True) and reading.get('power', 0) > 10:
                        relay_ref = db.reference('relay_control')
                        relay_ref.update({'fan_on': False, 'light_on': False})
                        print(f"    ⚠ Wastage detected! Auto-off relay triggered.")

            time.sleep(5)
    except KeyboardInterrupt:
        print("\n[OK] Inference loop stopped.")


# ── Entry point ──────────────────────────────────────────────────────────────
if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='NILM Random Forest Model')
    parser.add_argument('--train', action='store_true', help='Train the model')
    parser.add_argument('--infer', action='store_true', help='Run inference loop')
    args = parser.parse_args()

    if args.train:
        train()
    elif args.infer:
        infer()
    else:
        print("Usage: python train_model.py --train | --infer")
