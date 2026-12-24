const rateLimit = require('express-rate-limit');

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 300,
  standardHeaders: true, legacyHeaders: false,
  message: { success: false, error: 'Too many requests. Please try again later.' },
});

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, max: 20,
  standardHeaders: true, legacyHeaders: false,
  message: { success: false, error: 'Too many order attempts. Please wait.' },
});

const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, max: 30,
  standardHeaders: true, legacyHeaders: false,
  message: { success: false, error: 'Too many uploads. Please wait.' },
});

module.exports = { globalLimiter, orderLimiter, uploadLimiter };