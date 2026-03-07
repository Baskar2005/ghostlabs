/**
 * Express Application Configuration
 * ========================================
 * Main Express app setup with CORS, middleware, and routing.
 * Configured to accept requests from ngrok tunnel.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

// Load environment variables
require('dotenv').config();

// Import routes
const apiRoutes = require('./routes/apiRoutes');

// Import error handlers
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

// Import logger
const logger = require('./utils/logger');

// Create Express app
const app = express();

// ====================
// CORS CONFIGURATION
// ====================

/**
 * CORS (Cross-Origin Resource Sharing) Configuration
 * ========================================
 * Configured to allow all origins for ngrok tunnel access.
 * The Android app will make requests via the public ngrok HTTPS URL.
 */

/**
 * CORS options for dynamic origin handling
 * Accepts requests from any origin (including ngrok URLs)
 */
const corsOptions = {
  // Allow all origins (for ngrok and development)
  // In production, you might want to restrict this to specific domains
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    // In production, remove this and specify allowed origins
    if (!origin) {
      return callback(null, true);
    }
    
    // Get allowed origins from environment or use wildcard
    const allowedOrigins = process.env.CORS_ORIGIN === '*' 
      ? '*' 
      : (process.env.CORS_ORIGIN || '*').split(',').map(o => o.trim());
    
    // Check if origin is allowed
    if (allowedOrigins === '*' || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      // Log blocked origins in development
      if (process.env.NODE_ENV === 'development') {
        console.log('🔒 CORS blocked origin:', origin);
      }
      callback(null, true); // Allow anyway for ngrok
    }
  },
  
  // Allow credentials (cookies, authorization headers)
  credentials: true,
  
  // Allow these HTTP methods
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  
  // Allow these headers
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers',
    'ngrok-skip-browser-warning' // Common ngrok header
  ],
  
  // Expose these headers to client
  exposedHeaders: [
    'Content-Length', 
    'Content-Type',
    'X-Request-ID',
    'X-Response-Time'
  ],
  
  // Cache preflight requests for 1 day
  maxAge: 86400
};

// Apply CORS middleware
app.use(cors(corsOptions));

// Handle ngrok header specifically
app.use((req, res, next) => {
  // Check if request comes from ngrok
  const isNgrok = req.headers['x-forwarded-host']?.includes('ngrok') ||
                  req.headers['x-url']?.includes('ngrok');
  
  if (isNgrok) {
    console.log('🌐 Request from ngrok:', req.method, req.originalUrl);
  }
  
  next();
});


// ====================
// MIDDLEWARE
// ====================

// --------------------
// Body Parsing
// --------------------

// Parse JSON bodies (with size limit)
app.use(express.json({ 
  limit: process.env.MAX_JSON_SIZE || '10mb'
}));

// Parse URL-encoded bodies
app.use(express.urlencoded({ 
  extended: true,
  limit: process.env.MAX_JSON_SIZE || '10mb'
}));

// Parse multipart/form-data (handled by multer in controller)
// but Express needs to know about it
app.use(express.text());
app.use(express.raw({ type: 'application/octet-stream' }));


// --------------------
// Request Logging
// --------------------

// Request logging middleware
app.use((req, res, next) => {
  // Record request start time
  req.requestTime = Date.now();
  
  // Log request
  logger.debug(`${req.method} ${req.originalUrl}`);
  
  // Continue to next middleware
  next();
});


// --------------------
// Static Files
// --------------------

// Serve uploaded files
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
app.use('/uploads', express.static(path.join(__dirname, '..', uploadDir)));


// --------------------
// Rate Limiting (Basic)
// --------------------

// Simple in-memory rate limiting
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = parseInt(process.env.RATE_LIMIT_WINDOW) || 900000; // 15 minutes
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100;

app.use((req, res, next) => {
  // Skip rate limiting for health checks
  if (req.path === '/api/health') {
    return next();
  }
  
  // Get client identifier (IP or forwarded IP)
  const clientIp = req.headers['x-forwarded-for']?.split(',')[0] || 
                   req.connection?.remoteAddress || 
                   req.ip || 
                   'unknown';
  
  // Get current count
  const key = `${clientIp}:${req.path}`;
  const now = Date.now();
  const record = rateLimitMap.get(key);
  
  if (!record || now - record.windowStart > RATE_LIMIT_WINDOW) {
    // New window
    rateLimitMap.set(key, {
      windowStart: now,
      count: 1
    });
  } else {
    // Increment count
    record.count++;
    
    // Check if over limit
    if (record.count > RATE_LIMIT_MAX) {
      logger.warn(`Rate limit exceeded for ${clientIp} on ${req.path}`);
      return res.status(429).json({
        success: false,
        error: {
          message: 'Too many requests. Please try again later.',
          statusCode: 429
        }
      });
    }
  }
  
  // Clean up old entries periodically
  if (rateLimitMap.size > 10000) {
    for (const [k, v] of rateLimitMap) {
      if (now - v.windowStart > RATE_LIMIT_WINDOW) {
        rateLimitMap.delete(k);
      }
    }
  }
  
  next();
});


// ====================
// API ROUTES
// ====================

// Mount API routes under /api prefix
app.use('/api', apiRoutes);


// --------------------
// Root Route
// --------------------

// Root endpoint - API info
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Skin Analysis API Server',
    version: '1.0.0',
    documentation: '/api',
    health: '/api/health',
    endpoints: {
      analyzeSkin: 'POST /api/analyze-skin',
      recommendations: 'GET /api/recommendations/:condition',
      safetyFilter: 'POST /api/safety-filter',
      search: 'GET /api/search?q=query',
      ingredient: 'GET /api/ingredient/:name'
    }
  });
});


// ====================
// ERROR HANDLING
// ====================

// 404 handler - must be after all routes
app.use(notFoundHandler);

// Global error handler - must be last
app.use(errorHandler);


// ====================
// EXPORT APP
// ====================

module.exports = app;

