const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'codearena_dev_jwt_secret_change_in_production_2026';

function signToken(payload, expiresIn = '12h') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  if (req.query && req.query.token) {
    return req.query.token;
  }
  return null;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator access required' });
    }
    next();
  });
}

function requireStudent(req, res, next) {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'student') {
      return res.status(403).json({ error: 'Student access required' });
    }
    next();
  });
}

module.exports = {
  signToken,
  verifyToken,
  requireAuth,
  requireAdmin,
  requireStudent,
};
