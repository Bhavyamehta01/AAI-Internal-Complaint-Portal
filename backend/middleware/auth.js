const jwt = require('jsonwebtoken');
const isDev = process.env.NODE_ENV === 'development';
function maybeSkipAuth(req) {
  return isDev && req.headers.host && req.headers.host.includes('localhost');
}

// Verify JWT and assign req.user
function authenticateJWT(req, res, next) {
  // Development shortcut – skip JWT validation for localhost requests
  if (maybeSkipAuth(req)) {
    // Attach a dummy admin user so downstream code works
    req.user = { id: 0, name: 'dev‑user', role: 'admin' };
    return next();
  }

  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, process.env.JWT_SECRET || 'aai_internal_portal_secret_key_123!@#', (err, user) => {
      if (err) {
        return res.status(403).json({ error: 'Forbidden: Invalid or expired token' });
      }
      req.user = user;
      next();
    });
  } else {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
  }
}

// Verify admin role
function isAdmin(req, res, next) {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ error: 'Forbidden: Admin role required' });
    }
}

module.exports = {
    authenticateJWT,
    isAdmin
};
