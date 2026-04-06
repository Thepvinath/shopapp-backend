// backend/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true, // Removes extra whitespace: "  John  " → "John"
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true, // No two users can share an email
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Never return password in queries by default
    },
    role: {
      type: String,
      enum: ['user', 'admin'], // Only these two values allowed
      default: 'user',
    },
    profileImage: {
      type: String,
      default: 'https://www.gravatar.com/avatar/?d=mp', // Default avatar
    },
    address: {
      street: String,
      city: String,
      postalCode: String,
      country: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// -------------------------------------------------------
// MIDDLEWARE: Hash password BEFORE saving to database
// This runs automatically on user.save()
// -------------------------------------------------------
userSchema.pre('save', async function (next) {
  // Only hash if the password field was modified (not on profile updates)
  if (!this.isModified('password')) {
    return next();
  }

  // bcrypt "salt" adds randomness — cost factor 12 is secure & not too slow
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// -------------------------------------------------------
// INSTANCE METHOD: Compare entered password with hashed one
// Called as: user.matchPassword('enteredPassword')
// -------------------------------------------------------
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);