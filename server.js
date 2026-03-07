/**
 * Server Entry Point
 * ========================================
 * Starts the Express server and connects to MongoDB.
 * This is the main entry point for the application.
 */

const app = require('./backend/app');
const { connectDB } = require('./backend/config/db');
const logger = require('./backend/utils/logger');

// Load environment variables
require('dotenv').config();

// ====================
// SERVER CONFIGURATION
// ====================

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// ====================
// START SERVER
// ====================

/**
 * Start the Express server
 */
const startServer = async () => {
  try {
    // --------------------
    // Connect to MongoDB
    // --------------------
    console.log('\n========================================');
    console.log('🚀 Starting Skin Analysis API Server');
    console.log('========================================\n');

    await connectDB();

    // --------------------
    // Start HTTP Server
    // --------------------
    const server = app.listen(PORT, HOST, () => {
      console.log('\n✅ Server is running!');
      console.log('========================================');
      console.log(`🌐 Local:   http://localhost:${PORT}`);
      console.log(`🌐 Network: http://${HOST}:${PORT}`);
      console.log(`📚 API Docs: http://localhost:${PORT}/api`);
      console.log(`❤️  Health:   http://localhost:${PORT}/api/health`);
      console.log('========================================\n');
      
      console.log('📝 Available Endpoints:');
      console.log('   POST   /api/analyze-skin        - Analyze skin image');
      console.log('   GET    /api/recommendations/:condition - Get ingredient recommendations');
      console.log('   POST   /api/safety-filter       - Filter ingredients by safety');
      console.log('   GET    /api/search?q=query       - Search ingredients');
      console.log('   GET    /api/ingredient/:name     - Get ingredient details');
      console.log('========================================\n');

      console.log('🔧 To expose via ngrok:');
      console.log('   ngrok http 3000');
      console.log('========================================\n');
    });

    // --------------------
    // Handle Server Errors
    // --------------------
    
    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err) => {
      console.error('❌ Unhandled Promise Rejection:');
      console.error('  ', err.message);
      console.error('   Stack:', err.stack);
      
      // Graceful shutdown
      server.close(() => {
        console.log('🛑 Server closed due to unhandled rejection');
        process.exit(1);
      });
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (err) => {
      console.error('❌ Uncaught Exception:');
      console.error('  ', err.message);
      console.error('   Stack:', err.stack);
      
      // Graceful shutdown
      server.close(() => {
        console.log('🛑 Server closed due to uncaught exception');
        process.exit(1);
      });
    });

    // Handle SIGTERM (Docker, Kubernetes)
    process.on('SIGTERM', () => {
      console.log('📡 SIGTERM received, shutting down gracefully...');
      server.close(() => {
        console.log('🛑 Server closed');
        process.exit(0);
      });
    });

    // Handle SIGINT (Ctrl+C)
    process.on('SIGINT', () => {
      console.log('\n📡 SIGINT received, shutting down gracefully...');
      server.close(() => {
        console.log('🛑 Server closed');
        process.exit(0);
      });
    });

    return server;

  } catch (error) {
    console.error('❌ Failed to start server:');
    console.error('  ', error.message);
    console.error('   Stack:', error.stack);
    process.exit(1);
  }
};

// ====================
// RUN SERVER
// ====================

// Start the server
startServer();

module.exports = app;

