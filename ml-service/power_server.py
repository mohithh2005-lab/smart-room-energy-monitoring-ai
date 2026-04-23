"""
SmartEnergy AI — Real-Time System Power Server
===============================================
Streams live power metrics from your laptop's OS to the dashboard
via WebSocket at ws://localhost:8765.

Data sources:
  • psutil  — CPU %, memory %, battery %, CPU frequency
  • WMI     — Windows battery design voltage (optional, Windows-only)

Power model:
  total_power = base_watts
              + cpu_usage%  × cpu_tdp
              + cpu_usage%  × gpu_share   (integrated GPU estimate)
              + mem_usage%  × ram_scale
              + disk_idle

Voltage:
  • Plugged in   → 230 V AC  (India mains)
  • On battery   → WMI design voltage  OR  11.4 V (3-cell Li-Ion)
"""

from __future__ import annotations


import asyncio
import json
import time

import psutil
import websockets

# ── Power model constants ────────────────────────────────────────────────────
CPU_TDP_WATTS   = 45.0   # Adjust to your laptop's CPU TDP (W)
BASE_WATTS      = 18.0   # Display + SSD + chipset + fans baseline
GPU_SHARE_WATTS = 5.0    # Integrated GPU rough contribution
RAM_MAX_WATTS   = 2.0    # RAM power swing (on top of base)
DISK_WATTS      = 0.8    # NVMe SSD at typical idle

WALL_VOLTAGE    = 230.0  # India mains (V AC)
BATTERY_NOMINAL = 11.4   # 3-cell Li-Ion nominal (V DC)

SAMPLE_INTERVAL = 1.0    # Seconds between readings

# ── Optional Windows WMI for real battery voltage ────────────────────────────
try:
    import wmi as _wmi
    _W = _wmi.WMI()
    WMI_AVAILABLE = True
except Exception:
    _W = None
    WMI_AVAILABLE = False


def _wmi_battery_voltage() -> float:
    """Return design voltage (V) from WMI, or BATTERY_NOMINAL on error."""
    try:
        bats = _W.Win32_Battery()
        if bats and bats[0].DesignVoltage:
            return bats[0].DesignVoltage / 1000.0   # mV → V
    except Exception:
        pass
    return BATTERY_NOMINAL


def _classify_workload(cpu_pct: float) -> tuple[str, str, str]:
    """Return (icon, label, hex-color) based on CPU load."""
    if cpu_pct >= 80:
        return "🖥️",  "Heavy Compute",   "#ef4444"
    elif cpu_pct >= 50:
        return "⚡",  "Active Workload",  "#f59e0b"
    elif cpu_pct >= 20:
        return "💻",  "Light Usage",      "#38bdf8"
    else:
        return "🔋",  "Idle / Standby",   "#10b981"


def get_reading() -> dict:
    """Collect one reading and return a dashboard-compatible dict."""

    # ── CPU ─────────────────────────────────────────────────────────────────
    cpu_pct  = psutil.cpu_percent(interval=0.5)          # blocks 0.5 s
    cpu_freq = psutil.cpu_freq()
    cpu_ghz  = round(cpu_freq.current / 1000.0, 2) if cpu_freq else None

    # ── Memory ──────────────────────────────────────────────────────────────
    mem      = psutil.virtual_memory()
    mem_pct  = mem.percent

    # ── Battery ─────────────────────────────────────────────────────────────
    battery  = psutil.sensors_battery()
    plugged  = battery.power_plugged if battery else True
    bat_pct  = round(battery.percent, 1) if battery else None
    secs_left = battery.secsleft if battery and not plugged else None

    # ── Power estimation ────────────────────────────────────────────────────
    cpu_power   = (cpu_pct / 100.0) * CPU_TDP_WATTS
    gpu_power   = (cpu_pct / 100.0) * GPU_SHARE_WATTS
    ram_power   = (mem_pct / 100.0) * RAM_MAX_WATTS
    total_power = BASE_WATTS + cpu_power + gpu_power + ram_power + DISK_WATTS

    # ── Electrical ──────────────────────────────────────────────────────────
    if plugged:
        voltage      = WALL_VOLTAGE
        power_factor = round(0.90 + (cpu_pct / 100.0) * 0.07, 3)  # 0.90-0.97
    else:
        voltage      = _wmi_battery_voltage() if WMI_AVAILABLE else BATTERY_NOMINAL
        power_factor = 1.0                                           # pure DC

    current    = total_power / voltage
    energy_kwh = (total_power / 1000.0) / 3600.0    # 1-second window

    icon, label, color = _classify_workload(cpu_pct)

    return {
        # Core electrical
        "timestamp":       int(time.time() * 1000),
        "voltage":         round(voltage, 2),
        "current":         round(current, 4),
        "power":           round(total_power, 2),
        "power_factor":    power_factor,
        "energy_kwh":      round(energy_kwh, 8),

        # System metrics
        "cpu_percent":     round(cpu_pct, 1),
        "cpu_ghz":         cpu_ghz,
        "memory_percent":  round(mem_pct, 1),
        "battery_percent": bat_pct,
        "battery_mins":    round(secs_left / 60, 0) if secs_left and secs_left > 0 else None,
        "plugged_in":      plugged,

        # Dashboard-compatible fields
        "occupancy":       True,
        "appliance_label": label,
        "appliance_icon":  icon,
        "appliance_color": color,
        "device_label":    "laptop",
        "source":          "system_metrics",
    }


# ── WebSocket server ─────────────────────────────────────────────────────────
_clients: set = set()


async def handler(websocket):
    _clients.add(websocket)
    print(f"  ✓ Dashboard connected  [{websocket.remote_address}]  "
          f"(total clients: {len(_clients)})")
    try:
        while True:
            reading = get_reading()
            await websocket.send(json.dumps(reading))
            await asyncio.sleep(SAMPLE_INTERVAL)
    except websockets.exceptions.ConnectionClosed:
        pass
    finally:
        _clients.discard(websocket)
        print(f"  ✗ Dashboard disconnected  (total clients: {len(_clients)})")


async def main():
    print()
    print("╔══════════════════════════════════════════════╗")
    print("║   SmartEnergy AI — System Power Server       ║")
    print("╠══════════════════════════════════════════════╣")
    print("║   WebSocket  : ws://localhost:8765            ║")
    print(f"║   psutil     : {psutil.__version__:<30}║")
    print(f"║   WMI        : {'available' if WMI_AVAILABLE else 'not available (estimates only)':<30}║")
    print(f"║   Sample rate: {SAMPLE_INTERVAL}s                              ║")
    print("╚══════════════════════════════════════════════╝")
    print()
    print("  Waiting for dashboard to connect…")
    print("  Press Ctrl+C to stop.\n")

    async with websockets.serve(handler, "localhost", 8765):
        await asyncio.Future()   # run forever


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[!] Power server stopped.")
