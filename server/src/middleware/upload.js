const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Builds a Multer instance scoped to uploads/<subfolder>/, with a randomized
 * filename and an image-only file filter. Reused by any future module that
 * needs a file upload (vehicle docs, maintenance receipts, ...).
 */
const createUploader = (subfolder) => {
  const destination = path.join(process.cwd(), env.upload.dir, subfolder);
  fs.mkdirSync(destination, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, destination),
    filename: (req, file, cb) => {
      const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${path.extname(file.originalname)}`;
      cb(null, uniqueName);
    },
  });

  const fileFilter = (req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      cb(ApiError.badRequest('Only JPEG, PNG, or WEBP images are allowed'));
      return;
    }
    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: env.upload.maxFileSizeMb * 1024 * 1024 },
  });
};

module.exports = { createUploader };
