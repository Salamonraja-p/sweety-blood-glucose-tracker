const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const httpError = require('../utils/httpError');

module.exports = (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return next(httpError(401, 'Authentication required.'));
  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch {
    next(httpError(401, 'Invalid or expired token.'));
  }
};
