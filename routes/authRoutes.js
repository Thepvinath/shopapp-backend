// backend/routes/authRoutes.js
const express = require('express');
const router  = express.Router();

const {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  getAllUsers,
  toggleUserStatus,
} = require('../controllers/authController');

const { protect, admin } = require('../middleware/authMiddleware');

// ── Public routes (no token required) ────────────
router.post('/register', registerUser);
router.post('/login',    loginUser);

// ── Private routes (login required) ──────────────
router.get('/me',      protect, getMe);
router.put('/profile', protect, updateProfile);

// ── Admin only routes ─────────────────────────────
router.get('/users',             protect, admin, getAllUsers);
router.put('/users/:id/toggle',  protect, admin, toggleUserStatus);

module.exports = router;