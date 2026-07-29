const nodemailer = require('nodemailer');
const env = require('./env');
const logger = require('./logger');

// Tests never make real SMTP calls, regardless of whether real credentials
// are configured in the environment — same "test-environment exemption"
// pattern as the rate limiters (Module 14). Without this, the test suite
// depends on an external mail provider being reachable and correctly
// authenticated, which is slow, flaky, and a real credential leak risk.
const isConfigured = !env.isTest && Boolean(env.mail.host && env.mail.user && env.mail.pass);

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.port === 465,
      auth: { user: env.mail.user, pass: env.mail.pass },
    })
  : {
      // Dev/test fallback so the app never crashes for missing SMTP creds.
      sendMail: async (options) => {
        logger.warn(
          `SMTP not configured — email not sent. Would have sent: ${JSON.stringify({
            to: options.to,
            subject: options.subject,
          })}`
        );
        return { messageId: 'smtp-not-configured' };
      },
    };

module.exports = transporter;
