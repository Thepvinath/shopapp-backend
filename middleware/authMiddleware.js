// backend/middleware/authMiddleware.js
const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// ─────────────────────────────────────────────────
// protect — Check if user is logged in
// Use on any route that requires authentication
// ─────────────────────────────────────────────────
const protect = async (req, res, next) => {
  let token;

  // Token is sent in the Header like this:
  // Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Remove "Bearer " prefix, keep only the token
      token = req.headers.authorization.split(' ')[1];

      // Verify token — throws error if fake or expired
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Fetch user from DB and attach to req.user
      // select('-password') = exclude password field
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        res.status(401);
        throw new Error('User not found');
      }

      next(); // Pass — continue to next middleware
    } catch (error) {
      res.status(401);
      next(new Error('Not authorized — token invalid or expired'));
    }
  } else {
    res.status(401);
    next(new Error('Not authorized — no token provided'));
  }
};

// ─────────────────────────────────────────────────
// admin — Check if user has admin role
// Always use AFTER protect middleware
// ─────────────────────────────────────────────────
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next(); // Is admin — allow access
  } else {
    res.status(403);
    next(new Error('Access denied — admin only'));
  }
};

// ─────────────────────────────────────────────────
// optionalAuth — Login is optional
// Use on routes accessible to everyone
// but logged-in users get extra data
// ─────────────────────────────────────────────────
const optionalAuth = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
    } catch (error) {
      // No error thrown — req.user just stays null
      req.user = null;
    }
  }

  next(); // Always passes through
};

module.exports = { protect, admin, optionalAuth };