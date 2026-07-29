/*
  ESP32 + SIM7600 (4G/LTE) Fuel Telemetry Node — Airtel SIM
  Backend: Render free tier (HTTPS) + MongoDB Atlas free tier
  ----------------------------------------------------------
  Reads fuel level + GPS location and POSTs a telemetry reading to the
  fuel-theft-detection backend's device-authenticated ingestion endpoint.

  Backend contract (server/src/validators/telemetry.validator.js):
    POST https://{RENDER_HOST}/api/v1/telemetry
    Header: X-Device-Api-Key: <raw key from POST /devices/:id/api-key>
    Body (JSON):
      {
        "timestamp": "2026-07-29T10:15:00Z",
        "location": { "lat": 12.9716, "lng": 77.5946 },
        "fuelLevel": 63.5,          // 0-100
        "speed": 0,                  // optional
        "engineStatus": "off",       // optional: see ENGINE_STATUS_VALUES
        "batteryLevel": 92           // optional
      }

  Render free tier specifics this sketch accounts for:
    - Render only serves HTTPS (port 443) — this uses TinyGsmClientSecure,
      not a plain TinyGsmClient.
    - A free-tier service that's been idle 15+ min "spins down"; the next
      request has to cold-start it, which can take 30-50s. The HTTP
      response timeout below is set to 60s and failed sends are retried
      once, specifically to survive that cold start instead of giving up.
    - The modem's TLS stack does not validate the server certificate
      (typical for GSM modules) — acceptable here since the payload isn't
      sensitive, but don't reuse this pattern for anything that is.

  Libraries required (Arduino Library Manager):
    - TinyGSM        (vshymanskyy/TinyGSM)
    - ArduinoJson
    - ArduinoHttpClient

  Wiring (adjust pins to your board):
    ESP32 TX (26) -> SIM7600 RX
    ESP32 RX (27) -> SIM7600 TX
    ESP32 PWRKEY pin -> SIM7600 PWRKEY
    SIM7600 powered from its own 5V/2A+ supply (NOT the ESP32 3.3V rail) —
    LTE modules draw current spikes of 1-2A during registration/transmit.

  Airtel SIM notes:
    - Consumer data SIM APN is usually "airtelgprs.com", blank user/pass.
    - If this is an Airtel IoT/M2M SIM, Airtel provisions a dedicated APN —
      confirm with your Airtel IoT account rep, it will NOT be airtelgprs.com.
    - SIM7600 has built-in GNSS, no separate GPS module needed.
*/

#define TINY_GSM_MODEM_SIM7600
#include <TinyGsmClient.h>
#include <ArduinoJson.h>
#include <ArduinoHttpClient.h>

// ---------------- Airtel APN ----------------
const char apn[]      = "airtelgprs.com";
const char gprsUser[] = "";
const char gprsPass[] = "";

// ---------------- Backend (Render, HTTPS only) ----------------
// Host only — no "https://" prefix, no trailing slash, no path.
// e.g. "fuel-detection-api.onrender.com"
const char server[]        = "your-app-name.onrender.com";
const int  port             = 443;
const char telemetryPath[]  = "/api/v1/telemetry";
const char deviceApiKey[]   = "PASTE_RAW_DEVICE_API_KEY_HERE";

const uint16_t HTTP_RESPONSE_TIMEOUT_MS = 60000; // cover Render cold start
const int MAX_SEND_ATTEMPTS = 3;

// ---------------- Pins ----------------
#define MODEM_TX      26
#define MODEM_RX      27
#define MODEM_PWRKEY  4
#define FUEL_SENSOR_PIN 34   // ADC1 pin — resistive float sensor via voltage divider

HardwareSerial SerialAT(1);
TinyGsm modem(SerialAT);
TinyGsmClientSecure gsmClient(modem);
HttpClient http(gsmClient, server, port);

const unsigned long SEND_INTERVAL_MS = 30000; // 30s
unsigned long lastSend = 0;

void modemPowerOn() {
  pinMode(MODEM_PWRKEY, OUTPUT);
  digitalWrite(MODEM_PWRKEY, LOW);
  delay(100);
  digitalWrite(MODEM_PWRKEY, HIGH);
  delay(1000);
  digitalWrite(MODEM_PWRKEY, LOW);
}

// Calibrate raw ADC readings against your actual sensor/tank before trusting this.
float readFuelLevelPercent() {
  int raw = analogRead(FUEL_SENSOR_PIN); // 0-4095 on ESP32
  float pct = (raw / 4095.0) * 100.0;
  if (pct < 0) pct = 0;
  if (pct > 100) pct = 100;
  return pct;
}

bool getGpsFix(float &lat, float &lon) {
  for (int attempt = 0; attempt < 10; attempt++) {
    if (modem.getGPS(&lat, &lon)) {
      return true;
    }
    delay(2000);
  }
  return false;
}

String getIsoTimestamp() {
  int year, month, day, hour, mins, sec;
  float timezone;
  if (modem.getNetworkTime(&year, &month, &day, &hour, &mins, &sec, &timezone)) {
    char buf[25];
    snprintf(buf, sizeof(buf), "20%02d-%02d-%02dT%02d:%02d:%02dZ",
             year, month, day, hour, mins, sec);
    return String(buf);
  }
  return "";
}

// Render free tier can take 30-50s to wake from an idle "spin down".
// One failed attempt there is expected, not a real error — retry before
// giving up on the whole reading.
bool sendTelemetry(const String &payload) {
  for (int attempt = 1; attempt <= MAX_SEND_ATTEMPTS; attempt++) {
    Serial.println("Send attempt " + String(attempt) + "/" + String(MAX_SEND_ATTEMPTS));

    http.beginRequest();
    http.post(telemetryPath);
    http.sendHeader("Content-Type", "application/json");
    http.sendHeader("X-Device-Api-Key", deviceApiKey);
    http.sendHeader("Content-Length", payload.length());
    http.beginBody();
    http.print(payload);
    http.endRequest();

    int statusCode = http.responseStatusCode();
    String response = http.responseBody();

    if (statusCode > 0) {
      Serial.println("Response " + String(statusCode) + ": " + response);
      return statusCode >= 200 && statusCode < 300;
    }

    Serial.println("No response (likely Render cold start) — retrying in 10s");
    http.stop();
    delay(10000);
  }
  return false;
}

void setup() {
  Serial.begin(115200);
  SerialAT.begin(115200, SERIAL_8N1, MODEM_RX, MODEM_TX);

  modemPowerOn();
  delay(3000);

  Serial.println("Initializing modem...");
  modem.restart();

  Serial.print("Enabling GPS...");
  modem.enableGPS();
  Serial.println(" done");

  Serial.print("Connecting to Airtel APN...");
  if (modem.gprsConnect(apn, gprsUser, gprsPass)) {
    Serial.println(" OK");
  } else {
    Serial.println(" FAILED");
  }

  http.setHttpResponseTimeout(HTTP_RESPONSE_TIMEOUT_MS);
}

void loop() {
  if (millis() - lastSend < SEND_INTERVAL_MS) return;
  lastSend = millis();

  if (!modem.isGprsConnected()) {
    Serial.println("GPRS dropped, reconnecting...");
    modem.gprsConnect(apn, gprsUser, gprsPass);
  }

  float lat = 0, lon = 0;
  bool hasFix = getGpsFix(lat, lon);
  float fuelPct = readFuelLevelPercent();
  String ts = getIsoTimestamp();

  StaticJsonDocument<512> doc;
  doc["timestamp"] = ts.length() ? ts : "1970-01-01T00:00:00Z";
  doc["fuelLevel"] = fuelPct;
  if (hasFix) {
    JsonObject loc = doc.createNestedObject("location");
    loc["lat"] = lat;
    loc["lng"] = lon;
  } else {
    Serial.println("No GPS fix yet — sending fuel reading without location");
  }

  String payload;
  serializeJson(doc, payload);
  Serial.println("POST payload: " + payload);

  sendTelemetry(payload);
}
