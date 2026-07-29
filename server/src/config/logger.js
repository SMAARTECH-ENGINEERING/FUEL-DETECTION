const path = require('path');
const winston = require('winston');
require('winston-daily-rotate-file');
const env = require('./env');

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const consoleFormat = combine(
  colorize(),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack }) => `${ts} [${level}]: ${stack || message}`)
);

const fileFormat = combine(timestamp(), errors({ stack: true }), json());

const rotateTransport = (filename, level) =>
  new winston.transports.DailyRotateFile({
    filename: path.join(env.log.dir, `${filename}-%DATE%.log`),
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '14d',
    level,
    format: fileFormat,
  });

// Console logging is unconditional, including in production: in a
// containerized deployment, stdout is what `docker logs`/the platform's log
// aggregation actually reads, while the rotated files below live on the
// container's own (often ephemeral) filesystem — useful for a VM-style
// deployment or local archival, but not a substitute for stdout.
const logger = winston.createLogger({
  level: env.log.level,
  transports: [
    rotateTransport('combined'),
    rotateTransport('error', 'error'),
    new winston.transports.Console({ format: consoleFormat }),
  ],
  exitOnError: false,
});

module.exports = logger;
