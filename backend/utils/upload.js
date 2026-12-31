const multer = require('multer');

const ALLOWED_MIMES = ['image/jpeg','image/png','image/webp','image/jpg'];
// Netlify Functions accept a 6 MB buffered payload; binary bodies are base64
// encoded, so keep uploads at 4 MB to leave room for encoding overhead.
const MAX_SIZE = 4 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIMES.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, or WebP files are allowed'));
    }
    cb(null, true);
  }
});

module.exports = { upload, ALLOWED_MIMES, MAX_SIZE };
