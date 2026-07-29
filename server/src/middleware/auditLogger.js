const auditLogService = require('../services/auditLog.service');
const { redactSensitiveFields } = require('../utils/redact');
const { METHOD_TO_ACTION, AUDIT_EXCLUDED_PATH_PREFIXES } = require('../constants/auditLog');
const env = require('../config/env');

const MUTATING_METHODS = Object.keys(METHOD_TO_ACTION);

const RESOURCE_PATTERN = /^\/([a-zA-Z-]+)(?:\/([a-fA-F0-9]{24}))?/;

/**
 * Global, mounted once in app.js before routes — deliberately NOT wired into
 * any of the 21 existing modules' controllers/services. Registers a
 * `finish` listener so it runs after the full route chain (including each
 * route's own protect/requirePermission) has already populated req.user,
 * capturing the real outcome (status code) without any per-route
 * instrumentation. /auth and /telemetry are excluded — see
 * constants/auditLog.js for why.
 */
const auditLogger = (req, res, next) => {
  res.on('finish', () => {
    if (!MUTATING_METHODS.includes(req.method)) return;
    if (!req.user) return; // no authenticated actor to attribute this to

    // req.path can reflect an inner router's mount-relative view by the time
    // this fires (nested routers rewrite req.url/req.path during dispatch);
    // req.originalUrl is documented to stay the full, unmutated path for the
    // life of the request, so derive from that instead.
    const [pathOnly] = req.originalUrl.split('?');
    const relativePath = pathOnly.startsWith(env.apiPrefix) ? pathOnly.slice(env.apiPrefix.length) : pathOnly;
    if (AUDIT_EXCLUDED_PATH_PREFIXES.some((prefix) => relativePath.startsWith(prefix))) return;

    const match = relativePath.match(RESOURCE_PATTERN);
    const resource = match ? match[1] : relativePath;
    const resourceId = match ? match[2] || null : null;

    // Snapshot everything synchronously now (req.user/req.body are only
    // guaranteed live for the duration of this tick); the write itself is
    // deferred to setImmediate so it never contends with the very next
    // request's own database operations for the same connection/tick.
    const entry = {
      company: req.user.company || null,
      user: req.user.id,
      action: METHOD_TO_ACTION[req.method],
      resource,
      resourceId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      requestBody: redactSensitiveFields(req.body),
      ipAddress: req.ip,
      userAgent: req.get('user-agent') || null,
    };
    setImmediate(() => auditLogService.record(entry));
  });

  next();
};

module.exports = auditLogger;
