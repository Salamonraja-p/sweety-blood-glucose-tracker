const { rateLimit } = require('express-rate-limit');

function createAuthRateLimit(options = {}) { return rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    const retryAfter = Math.max(1, Math.ceil((req.rateLimit.resetTime.getTime() - Date.now()) / 1000));
    res.set('Retry-After', String(retryAfter));
    res.status(429).json({ error: 'Too many authentication attempts. Please try again later.', retryAfter });
  },
  ...options,
}); }

module.exports = createAuthRateLimit();
module.exports.createAuthRateLimit = createAuthRateLimit;
