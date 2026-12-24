const multer = require('multer');
const env = require('../config/env');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({
  storage: multer.memoryStorage(),       // stream straight to Supabase
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype))
      return cb(new Error('Only JPG, PNG or WEBP images are allowed'));
    cb(null, true);
  },
});

module.exports = { upload };