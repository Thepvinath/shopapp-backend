// backend/controllers/authController.js
const User = require('../models/User');
const jwt  = require('jsonwebtoken');

// ─────────────────────────────────────────────────
// Helper: Generate a JWT Token
// ─────────────────────────────────────────────────
const generateToken = (id) => {
  return jwt.sign(
    { id },                                        // Data stored inside the token
    process.env.JWT_SECRET,                        // Secret key to sign it
    { expiresIn: process.env.JWT_EXPIRE || '30d' } // Token expires in 30 days
  );
};

// Helper: Format user data to return in response
const userResponse = (user, token) => ({
  _id:          user._id,
  name:         user.name,
  email:        user.email,
  role:         user.role,
  profileImage: user.profileImage,
  address:      user.address,
  token,
});

// ─────────────────────────────────────────────────
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────────
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Please provide all required fields (name, email, password)');
    }

    if (password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters');
    }

    // Check if email is already taken
    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      res.status(400);
      throw new Error('An account with this email already exists');
    }

    // Create user — password is auto-hashed by pre-save hook in User model
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      data: userResponse(user, token),
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────
// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error('Please provide email and password');
    }

    // Must use .select('+password') because schema has select: false
    const user = await User.findOne({
      email: email.toLowerCase(),
    }).select('+password');

    if (!user) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    // Compare entered password with hashed password using model method
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    // Check if account is active
    if (!user.isActive) {
      res.status(403);
      throw new Error('Your account has been deactivated. Please contact support.');
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      data: userResponse(user, token),
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────
// @desc    Get currently logged-in user profile
// @route   GET /api/auth/me
// @access  Private
// ─────────────────────────────────────────────────
const getMe = async (req, res, next) => {
  try {
    // req.user is attached by protect middleware
    const user = await User.findById(req.user.id);

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────
// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
// ─────────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Only update fields that were actually sent
    if (req.body.name)         user.name         = req.body.name;
    if (req.body.email)        user.email        = req.body.email.toLowerCase();
    if (req.body.profileImage) user.profileImage = req.body.profileImage;
    if (req.body.address)      user.address      = { ...user.address, ...req.body.address };

    // Update password only if a new one is provided
    if (req.body.password) {
      if (req.body.password.length < 6) {
        res.status(400);
        throw new Error('New password must be at least 6 characters');
      }
      user.password = req.body.password; // Will be re-hashed by pre-save hook
    }

    const updatedUser = await user.save();
    const token = generateToken(updatedUser._id);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: userResponse(updatedUser, token),
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────
// @desc    Admin — Get all users
// @route   GET /api/auth/users
// @access  Private/Admin
// ─────────────────────────────────────────────────
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────
// @desc    Admin — Activate or deactivate a user
// @route   PUT /api/auth/users/:id/toggle
// @access  Private/Admin
// ─────────────────────────────────────────────────
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Prevent admin from deactivating their own account
    if (user._id.toString() === req.user.id.toString()) {
      res.status(400);
      throw new Error('You cannot deactivate your own account');
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User "${user.name}" has been ${user.isActive ? 'activated' : 'deactivated'}`,
      data: { isActive: user.isActive },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  getAllUsers,
  toggleUserStatus,
};