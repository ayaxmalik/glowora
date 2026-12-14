function notFound(req, res, next) {
  res.status(404).json({ error: 'Route not found' });
}

function errorHandler(err, req, res, next) {
  console.error('❌ Error:', err);

  // Multer upload errors are client-side validation failures, not server errors.
  if (err && err.name === 'MulterError') {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'File too large (maximum 5 MB)'
      : 'Invalid file upload';
    return res.status(status).json({ error: message });
  }

  // The upload fileFilter throws a regular Error for unsupported MIME types.
  if (err && /Only JPG, PNG, or WebP files are allowed/i.test(err.message || '')) {
    return res.status(400).json({ error: err.message });
  }

  if (err && err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  // Avoid leaking database/provider internals to public clients.
  res.status(500).json({ error: 'Internal server error' });
}

// Wrap async handlers
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { notFound, errorHandler, asyncHandler };
