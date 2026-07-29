const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const mongoSanitize = require("express-mongo-sanitize");
const hpp = require("hpp");
const swaggerUi = require("swagger-ui-express");

const env = require("./config/env");
const corsOptions = require("./config/corsOptions");
const swaggerSpec = require("./docs/swagger");
const requestLogger = require("./middleware/requestLogger");
const auditLogger = require("./middleware/auditLogger");
const { apiLimiter } = require("./middleware/rateLimiter");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const routes = require("./routes");

const app = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(compression());
// 10kb was fine while every body was a small admin CRUD payload; Module 9's
// batched telemetry ingestion (up to 500 readings) genuinely needs headroom.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(hpp());
app.use(requestLogger);
app.use(auditLogger);
app.use(env.apiPrefix, apiLimiter);

// A bare GET/HEAD / otherwise 404s (the whole API lives under env.apiPrefix)
// which reads as "the deployment is broken" to anyone opening the root URL
// in a browser or a platform's default health check — this is just a
// friendly pointer, not a real endpoint of its own.
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: `${env.appName} is running`,
    docs: "/api-docs",
    health: `${env.apiPrefix}/health`,
  });
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// Raw spec for tools that consume OpenAPI directly (Postman's "Import from
// URL", client codegen) instead of scraping the Swagger UI HTML.
app.get("/api-docs.json", (req, res) => res.json(swaggerSpec));
app.use("/uploads", express.static(path.join(process.cwd(), env.upload.dir)));

app.use(env.apiPrefix, routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
