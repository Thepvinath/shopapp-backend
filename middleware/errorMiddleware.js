// backend/middleware/errorMiddleware.js

// Middleware for 404 - Route Not Found
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  res.status(404);
  next(error); // Pass to the error handler below
};

// Main error handler — Express calls this when next(error) is called
// Note: Must have EXACTLY 4 parameters (err, req, res, next)
const errorHandler = (err, req, res, next) => {
  // Sometimes a 200 status slips through with an error — fix that
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message;

  // Special case: Mongoose "bad ObjectId" error (e.g. /api/products/notanid)
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 404;
    message = 'Resource not found';
  }

  // Special case: Mongoose duplicate key (e.g. email already exists)
  if (err.code === 11000) {
    statusCode = 400;
    message = `Duplicate value entered for ${Object.keys(err.keyValue)} field`;
  }

  // Special case: Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Only show the full error stack in development mode
    stack: process.env.NODE_ENV === 'development' ? err.stack : null,
  });
};

module.exports = { notFound, errorHandler };