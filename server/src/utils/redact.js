const { SENSITIVE_BODY_FIELDS, REDACTED_VALUE } = require('../constants/auditLog');

/**
 * Deep-clones and redacts known sensitive keys before an object is ever
 * persisted to the audit log — a log that leaked credentials would be a
 * worse security posture than no log at all.
 */
const redactSensitiveFields = (body) => {
  if (!body || typeof body !== 'object') return body;

  const clone = JSON.parse(JSON.stringify(body));

  const walk = (obj) => {
    Object.keys(obj).forEach((key) => {
      if (SENSITIVE_BODY_FIELDS.includes(key)) {
        obj[key] = REDACTED_VALUE;
      } else if (obj[key] && typeof obj[key] === 'object') {
        walk(obj[key]);
      }
    });
  };

  walk(clone);
  return clone;
};

module.exports = { redactSensitiveFields };
