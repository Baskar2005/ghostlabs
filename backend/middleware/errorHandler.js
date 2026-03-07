/**
 * Error Handler Middleware
 * ========================================
 * Centralized error handling for Express.js.
 * Catches all errors and returns proper HTTP responses.
 */

const logger = require('../utils/logger');

/**
 * Custom error class for API-specific errors
 * Allows distinguishing between different error types
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status code
   * @param {string} message - Error message
   * @param {boolean} isOperational - Whether this is an expected error
   */
  constructor(statusCode, message, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.timestamp = new Date().toISOString();
    
    // Capture stack trace in development
    if (process.env.NODE_ENV === 'development') {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  // Static methods for common error types
  
  static badRequest(message = 'Bad Request') {
    return new ApiError(400, message);
  }
  
  static unauthorized(message = 'Unauthorized') {
    return new ApiError(401, message);
  }
  
  static forbidden(message = 'Forbidden') {
    return new ApiError(403, message);
  }
  
  static notFound(message = 'Resource not found') {
    return new ApiError(404, message);
  }
  
  static conflict(message = 'Conflict') {
    return new ApiError(409, message);
  }
  
  static internal(message = 'Internal Server Error') {
    return new ApiError(500, message, false);
  }
  
  static serviceUnavailable(message = 'Service Unavailable') {
    return new ApiError(503, message);
  }
}

/**
 * Not Found handler - catches unmatched routes
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Route ${req.originalUrl} not found`,
      statusCode: 404,
      timestamp: new Date().toISOString()
    }
  });
};

/**
 * Main error handler middleware
 * Handles all errors thrown in the application
 * @param {Error} err - The error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const errorHandler = (err, req, res, next) => {
  // Set default values
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;
  
  // Log error details (development vs production)
  if (process.env.NODE_ENV === 'development') {
    console.error('🔴 Error Details:');
    console.error('   Status:', error.statusCode);
    console.error('   Message:', error.message);
    console.error('   Stack:', err.stack);
  } else {
    // In production, log only critical errors
    if (error.statusCode >= 500) {
      console.error(`[${new Date().toISOString()}] ${error.statusCode}: ${error.message}`);
    }
  }

  // Handle specific error types

  // Mongoose bad ObjectId (CastError)
  if (err.name === 'CastError') {
    const message = 'Resource not found - Invalid ID';
    error = ApiError.badRequest(message);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `Duplicate field value: ${field}. Please use another value.`;
    error = ApiError.conflict(message);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    const message = `Validation failed: ${messages.join(', ')}`;
    error = ApiError.badRequest(message);
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      error = ApiError.badRequest('File size exceeds the maximum limit');
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      error = ApiError.badRequest('Too many files uploaded');
    } else {
      error = ApiError.badRequest(`File upload error: ${err.message}`);
    }
  }

  // JSON parsing error
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    error = ApiError.badRequest('Invalid JSON in request body');
  }

  // Axios/API service errors
  if (err.response) {
    // External API returned an error
    const message = `External API error: ${err.response.status}`;
    error = ApiError.serviceUnavailable(message);
  }

  if (err.code === 'ECONNREFUSED') {
    error = ApiError.serviceUnavailable('Unable to connect to AI service');
  }

  // Build error response
  const response = {
    success: false,
    error: {
      message: error.message || 'Internal Server Error',
      statusCode: error.statusCode,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    },
    timestamp: new Date().toISOString()
  };

  // Send error response
  res.status(error.statusCode).json(response);
};

/**
 * Async handler wrapper
 * Wraps async route handlers to catch errors automatically
 * @param {Function} fn - Async route handler function
 * @returns {Function} Wrapped function with error handling
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Async handler wrapper with try-catch
 * Alternative implementation using try-catch
 * @param {Function} fn - Async route handler function
 * @returns {Function} Wrapped function with error handling
 */
const asyncHandlerTryCatch = (fn) => {
  return async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  ApiError,
  errorHandler,
  notFoundHandler,
  asyncHandler,
  asyncHandlerTryCatch
};

