/*
  ESP32 + WiFi Fuel Telemetry Node
  Backend: Render free tier (HTTPS) + MongoDB Atlas free tier
  ----------------------------------------------------------
  WiFi counterpart to firmware/esp32-sim7600-fuel-node — same payload,
  same endpoint, same auth. Use this for bench testing on your office/home
  WiFi before deploying the cellular (SIM7600) version to a vehicle, or as
  a permanent variant for any install that has WiFi coverage instead of a
  SIM card.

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
    - HTTPClient timeout is set to 60s and a failed send is retried, to
      survive the 30-50s cold start when the free-tier service has spun
      down after 15 min idle.
    - client.setInsecure() skips server certificate validation (standard
      for constrained IoT devices without a CA trust store). Fine for this
      payload; don't reuse the pattern for anything sensitive.

  No separate GSM module here — GPS comes from a NEO-6M module on Serial2
  instead of the SIM7600's built-in GNSS. If your board has no GPS module
  wired up, set HAS_GPS_MODULE to false below and it will just send
  fuelLevel with no location.

  Libraries required (Arduino Library Manager):
    - ArduinoJson
    - TinyGPSPlus       (mikalhart/TinyGPSPlus) — only if HAS_GPS_MODULE

  Wiring:
    NEO-6M GPS TX -> ESP32 RX2 (16)
    NEO-6M GPS RX -> ESP32 TX2 (17)
    Fuel sensor   -> ESP32 ADC1 pin 34 (voltage divider from resistive float sensor)
*/

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <time.h>

#define HAS_GPS_MODULE true
#if HAS_GPS_MODULE
#include <TinyGPSPlus.h>
HardwareSerial SerialGPS(2);
TinyGPSPlus gps;
#endif

// ---------------- WiFi ----------------
const char wifiSsid[] = "YOUR_WIFI_SSID";
const char wifiPass[] = "YOUR_WIFI_PASSWORD";

// ---------------- Backend (Render, HTTPS only) ----------------
// Full URL this time (HTTPClient wants it, unlike the GSM/TinyGSM version).
const char telemetryUrl[] = "https://your-app-name.onrender.com/api/v1/telemetry";
const char deviceApiKey[] = "PASTE_RAW_DEVICE_API_KEY_HERE";

const uint32_t HTTP_TIMEOUT_MS = 60000; // cover Render cold start
const int MAX_SEND_ATTEMPTS = 3;

// ---------------- Pins ----------------
#define FUEL_SENSOR_PIN 34   // ADC1 pin — resistive float sensor via voltage divider
#define GPS_RX_PIN 16
#define GPS_TX_PIN 17

const unsigned long SEND_INTERVAL_MS = 30000; // 30s
unsigned long lastSend = 0;

void connectWifi() {
  Serial.print("Connecting to WiFi...");
  WiFi.begin(wifiSsid, wifiPass);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println(" OK, IP: " + WiFi.localIP().toString());
}

void syncTime() {
  // NTP — WiFi has real internet access, no need for network-provided time
  // the way the GSM version pulls it from the modem.
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
  Serial.print("Waiting for NTP time sync...");
  time_t now = time(nullptr);
  while (now < 8 * 3600 * 2) { // wait until it's clearly past epoch
    delay(500);
    Serial.print(".");
    now = time(nullptr);
  }
  Serial.println(" OK");
}

String getIsoTimestamp() {
  time_t now = time(nullptr);
  struct tm timeinfo;
  gmtime_r(&now, &timeinfo);
  char buf[25];
  strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
  return String(buf);
}

// Calibrate raw ADC readings against your actual sensor/tank before trusting this.
float readFuelLevelPercent() {
  int raw = analogRead(FUEL_SENSOR_PIN); // 0-4095 on ESP32
  float pct = (raw / 4095.0) * 100.0;
  if (pct < 0) pct = 0;
  if (pct > 100) pct = 100;
  return pct;
}

#if HAS_GPS_MODULE
bool getGpsFix(double &lat, double &lon) {
  unsigned long start = millis();
  while (millis() - start < 3000) {
    while (SerialGPS.available()) {
      gps.encode(SerialGPS.read());
    }
  }
  if (gps.location.isValid() && gps.location.isUpdated()) {
    lat = gps.location.lat();
    lon = gps.location.lng();
    return true;
  }
  return false;
}
#endif

// Render free tier can take 30-50s to wake from an idle "spin down".
// One failed attempt there is expected, not a real error — retry before
// giving up on the whole reading.
bool sendTelemetry(const String &payload) {
  for (int attempt = 1; attempt <= MAX_SEND_ATTEMPTS; attempt++) {
    Serial.println("Send attempt " + String(attempt) + "/" + String(MAX_SEND_ATTEMPTS));

    WiFiClientSecure client;
    client.setInsecure(); // no CA store on the device — see header note

    HTTPClient http;
    http.setTimeout(HTTP_TIMEOUT_MS);
    http.begin(client, telemetryUrl);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-Device-Api-Key", deviceApiKey);

    int statusCode = http.POST(payload);
    String response = statusCode > 0 ? http.getString() : "";
    http.end();

    if (statusCode > 0) {
      Serial.println("Response " + String(statusCode) + ": " + response);
      return statusCode >= 200 && statusCode < 300;
    }

    Serial.println("No response (likely Render cold start) — retrying in 10s");
    delay(10000);
  }
  return false;
}

void setup() {
  Serial.begin(115200);
#if HAS_GPS_MODULE
  SerialGPS.begin(9600, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);
#endif

  connectWifi();
  syncTime();
}

void loop() {
  if (millis() - lastSend < SEND_INTERVAL_MS) return;
  lastSend = millis();

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi dropped, reconnecting...");
    connectWifi();
  }

  float fuelPct = readFuelLevelPercent();
  String ts = getIsoTimestamp();

  StaticJsonDocument<512> doc;
  doc["timestamp"] = ts;
  doc["fuelLevel"] = fuelPct;

#if HAS_GPS_MODULE
  double lat, lon;
  if (getGpsFix(lat, lon)) {
    JsonObject loc = doc.createNestedObject("location");
    loc["lat"] = lat;
    loc["lng"] = lon;
  } else {
    Serial.println("No GPS fix yet — sending fuel reading without location");
  }
#endif

  String payload;
  serializeJson(doc, payload);
  Serial.println("POST payload: " + payload);

  sendTelemetry(payload);
}
