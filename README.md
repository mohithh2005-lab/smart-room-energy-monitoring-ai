# AI-Based Smart Room Energy Monitoring and Optimization System

> **An intelligent, non-intrusive IoT solution for real-time energy monitoring, NILM-based appliance classification, occupancy detection, and automated relay control.**

---

## 📐 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        HARDWARE LAYER                           │
│  ZMPT101B ──┐                                                   │
│  ACS712    ─┼─► ESP32 ─── WiFi ─► Firebase Realtime DB         │
│  PIR        ─┘              │                                   │
│  Relay ◄────────────────────┘                                   │
└─────────────────────────────────────────────────────────────────┘
         │ Firebase Realtime DB │
┌────────▼────────────────────▼───────────────────────────────────┐
│                      SOFTWARE LAYER                             │
│  Python ML Service ──────────► Random Forest NILM Classifier   │
│  React Dashboard   ──────────► Live Charts, Alerts, Controls   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔌 Hardware Wiring Diagram

```
ESP32 GPIO   Component       Notes
─────────────────────────────────────────────────────
GPIO 34  ←── ZMPT101B OUT    Voltage sensor ADC input
GPIO 35  ←── ACS712 OUT      Current sensor ADC input
GPIO 26  ←── PIR HC-SR501    Motion sensor digital out
GPIO 25  ──► Relay IN1       Fan control (active LOW)
GPIO 27  ──► Relay IN2       Light control (active LOW)
GPIO  2  ──► LED (built-in)  Status indicator
3.3V     ──► ZMPT101B VCC
5V       ──► ACS712 VCC, PIR VCC, Relay VCC
GND      ──► All GND pins
```

---

## 📁 Project Structure

```
smart-room-energy-monitoring-ai/
├── dashboard/              ← Vite + React web dashboard
│   ├── src/
│   │   ├── App.jsx         ← Main app shell with sidebar navigation
│   │   ├── index.css       ← Dark glassmorphism design system
│   │   ├── firebase.js     ← Firebase SDK config
│   │   ├── mockData.js     ← Demo mode data generator
│   │   ├── hooks/
│   │   │   └── useEnergyData.js   ← Unified Firebase/mock data hook
│   │   └── components/
│   │       ├── LiveMonitor.jsx    ← Real-time gauge & metrics
│   │       ├── EnergyHistory.jsx  ← Power/voltage/current charts
│   │       ├── NILMChart.jsx      ← Appliance detection donut chart
│   │       ├── AlertsCenter.jsx   ← Wastage alert feed
│   │       └── RelayControl.jsx   ← Device toggle panel
│   └── package.json
│
├── ml-service/             ← Python NILM ML pipeline
│   ├── simulate_data.py    ← Synthetic sensor data generator
│   ├── train_model.py      ← Random Forest training + inference loop
│   ├── requirements.txt    ← Python dependencies
│   └── data/               ← Generated training CSV (auto-created)
│
├── esp32-firmware/         ← Arduino sketch
│   └── firmware.ino        ← ESP32 sensor + Firebase + relay code
│
└── README.md               ← This file
```

---

## 🚀 Quick Start

### 1. Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project
3. Enable **Realtime Database** in test mode
4. Add a Web App → copy the `firebaseConfig` object
5. Paste it into `dashboard/src/firebase.js`
6. For the Python ML service, download the **Service Account JSON** from:
   `Project Settings → Service Accounts → Generate new private key`
   Save as `ml-service/serviceAccountKey.json`

### 2. Dashboard (No Firebase needed — runs in Demo Mode)

```bash
cd dashboard
npm install
npm run dev
# Open: http://localhost:5173
```

The dashboard runs in **Demo Mode** automatically when Firebase isn't configured —
it generates realistic sensor data locally.

### 3. Python ML Service

```bash
cd ml-service
pip install -r requirements.txt

# Step 1: Generate 10,000 synthetic training samples
python simulate_data.py --mode csv --rows 10000

# Step 2: Train the Random Forest model
python train_model.py --train

# Step 3: Stream live readings to Firebase (requires serviceAccountKey.json)
python simulate_data.py --mode firebase

# Step 4: Run real-time NILM inference
python train_model.py --infer
```

### 4. ESP32 Firmware

1. Install [Arduino IDE 2.x](https://www.arduino.cc/en/software)
2. Add ESP32 board: `https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json`
3. Install libraries via Library Manager:
   - `Firebase ESP32 Client` by Mobizt
   - `ArduinoJson` by Benoit Blanchon
4. Open `esp32-firmware/firmware.ino`
5. Fill in your WiFi credentials and Firebase host/auth
6. Select Board: `ESP32 Dev Module`
7. Upload and open Serial Monitor at 115200 baud

---

## 🧠 ML Model Details

| Parameter                | Value                      |
|--------------------------|---------------------------|
| Algorithm                | Random Forest Classifier   |
| Estimators               | 200 trees                  |
| Features                 | 10 engineered features     |
| Training samples         | 10,000 synthetic readings  |
| Expected accuracy        | >95% (cross-validated)     |
| Inference latency        | <10ms per prediction       |
| Auto-relay trigger       | Wastage detected → OFF     |

### Engineered NILM Features
- Active Power (W), Apparent Power (VA), Reactive Power (VAR)
- RMS Voltage, RMS Current
- Power Factor, Current/Voltage Ratio
- Normalized Power, Log Power, Energy Window (Wh)

### Appliance Classes
| Label       | Typical Power | Description              |
|-------------|---------------|--------------------------|
| `fan`       | 30–70 W       | Ceiling fan (low / high) |
| `light`     | 8–28 W        | LED bulb / CFL           |
| `tv`        | 80–120 W      | Television               |
| `ac`        | 900–1500 W    | Air conditioner          |
| `idle`      | 2–5 W         | Standby/background load  |

---

## 📊 Dashboard Features

| Page               | Description                                           |
|--------------------|-------------------------------------------------------|
| **Live Monitor**   | Animated power gauge, V/I/P metric cards, occupancy badge, NILM detection chip |
| **Energy History** | Area + line charts of power, voltage, current over time |
| **NILM Appliances**| Donut pie chart, detection log bars, AI insights (avg power, wastage events) |
| **Alerts Center**  | Animated alert feed with auto-dismiss, rule legend     |
| **Relay Control**  | Per-device toggle cards, emergency all-on/off, relay info panel |

---

## 🔒 Firebase Database Structure

```json
{
  "energy_data": {
    "-NxABC123": {
      "timestamp": 1713450000000,
      "voltage": 220.5,
      "current": 0.295,
      "power": 65.2,
      "energy_kwh": 0.000091,
      "power_factor": 0.95,
      "occupancy": true,
      "appliance_label": "Fan (High)",
      "device_label": "fan",
      "predicted_label": "fan",
      "confidence": 0.97
    }
  },
  "alerts": {
    "-NxDEF456": {
      "type": "warn",
      "title": "Energy Wastage Detected",
      "power": 65.2,
      "timestamp": 1713450000000
    }
  },
  "relay_control": {
    "fan_on": false,
    "light_on": true,
    "tv_on": false,
    "ac_on": false
  }
}
```

---

## 🔧 Calibration Notes

- **Voltage**: Adjust `VOLTAGE_CALIB` in firmware to match actual transformer turns ratio
- **Current**: ACS712-30A has 66mV/A sensitivity; adjust `CURRENT_CALIB` by measuring a known load
- **PIR**: Adjust sensitivity and delay potentiometers on HC-SR501 module
- **Relay**: Module is active-LOW by default; invert logic if your module is active-HIGH

---

## 📄 License

MIT License — free to use for academic and commercial projects.
