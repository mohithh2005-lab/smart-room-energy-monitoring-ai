/*
 * =============================================================================
 * AI-Based Smart Room Energy Monitoring System — ESP32 Firmware
 * =============================================================================
 * Hardware:
 *   - ESP32 DevKit v1
 *   - ZMPT101B   → Voltage sensor → GPIO 34 (ADC1_CH6)
 *   - ACS712-30A → Current sensor → GPIO 35 (ADC1_CH7)
 *   - PIR HC-SR501 → Occupancy  → GPIO 26 (Digital Input)
 *   - Relay Module (4-ch)       → GPIO 25 (Fan), GPIO 27 (Light)
 *   - LED indicator             → GPIO 2  (built-in)
 *
 * Libraries (install via Arduino Library Manager):
 *   - Firebase ESP32 Client by Mobizt  v4.x
 *   - ArduinoJson by Benoit Blanchon   v7.x
 *
 * =============================================================================
 */

#include <WiFi.h>
#include <FirebaseESP32.h>
#include <ArduinoJson.h>

// ── WiFi credentials ─────────────────────────────────────────────────────────
#define WIFI_SSID     "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

// ── Firebase credentials ─────────────────────────────────────────────────────
#define FIREBASE_HOST "YOUR_PROJECT-default-rtdb.firebaseio.com"
#define FIREBASE_AUTH "YOUR_DATABASE_SECRET_OR_TOKEN"

// ── Pin definitions ──────────────────────────────────────────────────────────
#define VOLTAGE_SENSOR_PIN  34   // ZMPT101B ADC input
#define CURRENT_SENSOR_PIN  35   // ACS712 ADC input
#define PIR_SENSOR_PIN      26   // HC-SR501 digital output
#define RELAY_FAN_PIN       25   // Relay IN1 (active LOW by default)
#define RELAY_LIGHT_PIN     27   // Relay IN2
#define LED_PIN             2    // Built-in LED

// ── Calibration constants ────────────────────────────────────────────────────
#define VOLTAGE_CALIB       233.0f  // Adjust based on your transformer ratio
#define CURRENT_CALIB       30.0f   // ACS712-30A → 66mV/A (adjust after calibration)
#define ADC_REF_VOLTAGE     3.3f    // ESP32 ADC reference
#define ADC_RESOLUTION      4095.0f // 12-bit ADC
#define SAMPLES             500     // AC samples per RMS calculation
#define SAMPLE_INTERVAL_US  100     // 100µs between samples (10kHz sampling)

// ── Intervals ────────────────────────────────────────────────────────────────
#define PUSH_INTERVAL_MS    5000    // Push to Firebase every 5 seconds
#define RELAY_CHECK_MS      1000    // Check relay commands every 1 second

// ── Global objects ────────────────────────────────────────────────────────────
FirebaseData  fbData;
FirebaseAuth  fbAuth;
FirebaseConfig fbConfig;

unsigned long lastPushTime    = 0;
unsigned long lastRelayCheck  = 0;
float         energyAccumKWh  = 0.0f;
bool          relayFanOn      = false;
bool          relayLightOn    = false;

// ── RMS voltage calculation ───────────────────────────────────────────────────
float readVoltageRMS() {
  long sumSq = 0;
  for (int i = 0; i < SAMPLES; i++) {
    int raw = analogRead(VOLTAGE_SENSOR_PIN);
    // Center around midpoint (2048) for AC signal
    long centered = (long)raw - 2048;
    sumSq += centered * centered;
    delayMicroseconds(SAMPLE_INTERVAL_US);
  }
  float rmsRaw = sqrt((float)sumSq / SAMPLES);
  // Scale to actual voltage
  return (rmsRaw / ADC_RESOLUTION) * ADC_REF_VOLTAGE * VOLTAGE_CALIB;
}

// ── RMS current calculation ───────────────────────────────────────────────────
float readCurrentRMS() {
  long sumSq = 0;
  for (int i = 0; i < SAMPLES; i++) {
    int raw = analogRead(CURRENT_SENSOR_PIN);
    long centered = (long)raw - 2048;
    sumSq += centered * centered;
    delayMicroseconds(SAMPLE_INTERVAL_US);
  }
  float rmsRaw = sqrt((float)sumSq / SAMPLES);
  return (rmsRaw / ADC_RESOLUTION) * ADC_REF_VOLTAGE * CURRENT_CALIB;
}

// ── Push reading to Firebase ──────────────────────────────────────────────────
void pushReading(float voltage, float current, float power, bool occupied) {
  float energyWindow = (power / 1000.0f) * (PUSH_INTERVAL_MS / 3600000.0f);
  energyAccumKWh += energyWindow;

  StaticJsonDocument<256> doc;
  doc["timestamp"]       = millis();  // Use server timestamp in production
  doc["voltage"]         = round(voltage * 100) / 100.0;
  doc["current"]         = round(current * 10000) / 10000.0;
  doc["power"]           = round(power * 100) / 100.0;
  doc["energy_kwh"]      = energyAccumKWh;
  doc["power_factor"]    = 0.95;  // Fixed estimate; use phase-shift measurement for real PF
  doc["occupancy"]       = occupied;

  char payload[256];
  serializeJson(doc, payload);

  if (Firebase.pushJSON(fbData, "/energy_data", payload)) {
    Serial.printf("[Firebase] Pushed: %.1fW | %.1fV | occ=%d\n",
                  power, voltage, occupied);
    // Flash LED to indicate successful push
    digitalWrite(LED_PIN, HIGH);
    delay(60);
    digitalWrite(LED_PIN, LOW);
  } else {
    Serial.printf("[Firebase] Push failed: %s\n", fbData.errorReason().c_str());
  }

  // Alert: device on, room unoccupied
  if (!occupied && power > 10.0f) {
    StaticJsonDocument<128> alert;
    alert["type"]  = "warn";
    alert["title"] = "Energy Wastage Detected";
    alert["power"] = power;
    char alertBuf[128];
    serializeJson(alert, alertBuf);
    Firebase.pushJSON(fbData, "/alerts", alertBuf);
  }
}

// ── Poll relay commands from Firebase ────────────────────────────────────────
void checkRelayCommands() {
  if (Firebase.getBool(fbData, "/relay_control/fan_on")) {
    bool newFanState = fbData.boolData();
    if (newFanState != relayFanOn) {
      relayFanOn = newFanState;
      // Active-LOW relay: LOW = ON, HIGH = OFF
      digitalWrite(RELAY_FAN_PIN, relayFanOn ? LOW : HIGH);
      Serial.printf("[Relay] Fan → %s\n", relayFanOn ? "ON" : "OFF");
    }
  }

  if (Firebase.getBool(fbData, "/relay_control/light_on")) {
    bool newLightState = fbData.boolData();
    if (newLightState != relayLightOn) {
      relayLightOn = newLightState;
      digitalWrite(RELAY_LIGHT_PIN, relayLightOn ? LOW : HIGH);
      Serial.printf("[Relay] Light → %s\n", relayLightOn ? "ON" : "OFF");
    }
  }
}

// ── Setup ─────────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(500);

  // Pin modes
  pinMode(PIR_SENSOR_PIN,   INPUT);
  pinMode(RELAY_FAN_PIN,    OUTPUT);
  pinMode(RELAY_LIGHT_PIN,  OUTPUT);
  pinMode(LED_PIN,          OUTPUT);

  // Relays off initially (active LOW)
  digitalWrite(RELAY_FAN_PIN,   HIGH);
  digitalWrite(RELAY_LIGHT_PIN, HIGH);
  digitalWrite(LED_PIN,         LOW);

  // ADC configuration
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);  // Full 3.3V range

  // WiFi connection
  Serial.printf("\n[WiFi] Connecting to %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WiFi] Connected! IP: %s\n", WiFi.localIP().toString().c_str());
    // Blink 3 times on connect
    for (int i = 0; i < 3; i++) {
      digitalWrite(LED_PIN, HIGH); delay(100);
      digitalWrite(LED_PIN, LOW);  delay(100);
    }
  } else {
    Serial.println("\n[WiFi] Failed to connect. Running in offline mode.");
    // Continuous slow blink in offline mode
  }

  // Firebase init
  fbConfig.host           = FIREBASE_HOST;
  fbConfig.signer.tokens.legacy_token = FIREBASE_AUTH;
  Firebase.begin(&fbConfig, &fbAuth);
  Firebase.reconnectWiFi(true);
  fbData.setResponseSize(4096);

  Serial.println("[✓] System ready. Starting sensor loop...\n");
}

// ── Loop ──────────────────────────────────────────────────────────────────────
void loop() {
  unsigned long now = millis();

  // ── Relay command check ──
  if (now - lastRelayCheck >= RELAY_CHECK_MS && WiFi.status() == WL_CONNECTED) {
    checkRelayCommands();
    lastRelayCheck = now;
  }

  // ── Sensor reading & push ──
  if (now - lastPushTime >= PUSH_INTERVAL_MS) {
    // Read sensors
    float voltage  = readVoltageRMS();
    float current  = readCurrentRMS();
    float power    = voltage * current * 0.95f;  // Assumed PF = 0.95
    bool  occupied = digitalRead(PIR_SENSOR_PIN) == HIGH;

    // Print to Serial for debugging
    Serial.printf("[Sensors] V=%.2f  I=%.4f  P=%.2f  occ=%d\n",
                  voltage, current, power, occupied);

    // Push to Firebase
    if (WiFi.status() == WL_CONNECTED) {
      pushReading(voltage, current, power, occupied);
    }

    lastPushTime = now;
  }
}
