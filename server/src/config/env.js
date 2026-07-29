const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(process.cwd(), ".env") });

const nodeEnv = process.env.NODE_ENV || "development";
const isProd = nodeEnv === "production";

// The 'changeme_*' fallbacks below exist purely for local dev/test
// convenience. In production they would be a real security hole: anyone
// could read the fallback string straight out of this file (or this
// project's own README) and forge a valid token for any role, including
// super_admin. Fail the process at boot instead of silently running
// insecurely — a crash on deploy is loud and immediate; a forged admin
// token in the wild is neither.
const REQUIRED_IN_PRODUCTION = [
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "MONGO_URI",
];

if (isProd) {
  const missing = REQUIRED_IN_PRODUCTION.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    // eslint-disable-next-line no-console
    console.error(
      `[env] Refusing to start in production with missing environment variable(s): ${missing.join(", ")}`,
    );
    process.exit(1);
  }
} else if (!process.env.MONGO_URI && nodeEnv !== "test") {
  // eslint-disable-next-line no-console
  console.warn(
    "[env] MONGO_URI is not set — falling back to a local default. Fine for dev, not for production.",
  );
}

const env = {
  nodeEnv,
  isProd,
  isTest: nodeEnv === "test",
  port: Number(process.env.PORT) || 5000,
  apiPrefix: process.env.API_PREFIX || "/api/v1",
  appName: process.env.APP_NAME || "Fuel Theft Detection System",
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",

  mongoUri:
    nodeEnv === "test"
      ? process.env.MONGO_URI_TEST ||
        "mongodb://127.0.0.1:27017/fuel_theft_detection_test"
      : process.env.MONGO_URI ||
        "mongodb://127.0.0.1:27017/fuel_theft_detection",

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || "changeme_access_secret",
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    refreshSecret: process.env.JWT_REFRESH_SECRET || "changeme_refresh_secret",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    refreshExpiresInMs:
      Number(process.env.JWT_REFRESH_EXPIRES_IN_MS) || 7 * 24 * 60 * 60 * 1000,
  },

  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,

  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 300,
  },

  log: {
    level: process.env.LOG_LEVEL || "info",
    dir: process.env.LOG_DIR || "logs",
  },

  mail: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from:
      process.env.MAIL_FROM || "Fuel Theft Detection <no-reply@example.com>",
  },

  upload: {
    dir: process.env.UPLOAD_DIR || "uploads",
    maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 5,
  },
};

module.exports = env;
