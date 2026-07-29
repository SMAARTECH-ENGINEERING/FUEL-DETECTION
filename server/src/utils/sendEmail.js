const transporter = require('../config/mail');
const env = require('../config/env');

const sendEmail = async ({ to, subject, html, text }) =>
  transporter.sendMail({
    from: env.mail.from,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, ''),
  });

module.exports = sendEmail;
