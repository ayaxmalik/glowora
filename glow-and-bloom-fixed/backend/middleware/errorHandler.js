const logger = require('../utils/logger');

function notFound(req, res) {
  res.status(404).json({ success: false, error: 'Route not found' });
}

function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  logger.error(err.message);
  res.status(status).json({
    success: false,
    error: err.message || 'Internal server error',
  });
}

module.exports = { notFound, errorHandler };