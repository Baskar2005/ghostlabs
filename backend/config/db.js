/**
 * MongoDB Database Configuration
 * ========================================
 * This module handles the connection to MongoDB using Mongoose.
 * It provides connection management, error handling, and 
 * disconnection functionality.
 */

const mongoose = require('mongoose');

// Load environment variables
require('dotenv').config();

/**
 * MongoDB connection options
 * These options ensure stable connections and proper behavior
 */
const mongooseOptions = {
  // Use new URL parser (required for some features)
  useNewUrlParser: true,
  
  // Maximum time to wait for connection (ms)
  connectTimeoutMS: 10000,
  
  // Maximum time for operations (ms)
  socketTimeoutMS: 45000,
  
  // Enable retry on failure
  retryWrites: true,
  
  // Enable retry on reads
  retryReads: true,
  
  // Maximum pool size (concurrent connections)
  maxPoolSize: 10,
  
  // Minimum pool size
  minPoolSize: 2,
};

/**
 * Connect to MongoDB database
 * @returns {Promise<void>} Resolves when connected
 * @throws {Error} If connection fails
 */
const connectDB = async () => {
  try {
    // Get MongoDB URI from environment variables
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/skin_analysis';
    
    console.log('🔄 Attempting to connect to MongoDB...');
    console.log(`   URI: ${mongoURI}`);
    
    // Establish connection
    const connection = await mongoose.connect(mongoURI, mongooseOptions);
    
    console.log('✅ MongoDB connected successfully!');
    console.log(`   Database: ${connection.connection.name}`);
    console.log(`   Host: ${connection.connection.host}`);
    console.log(`   Port: ${connection.connection.port}`);
    
    // Return the connection for reference
    return connection;
    
  } catch (error) {
    // Handle connection errors - make it optional for demo
    console.warn('⚠️  MongoDB connection failed (server will run without database):');
    console.warn(`   Error: ${error.message}`);
    console.warn('   To enable database, start MongoDB and restart the server.');
    
    // Return null instead of throwing - server can run without DB
    return null;
  }
};

/**
 * Get the current connection status
 * @returns {String} Connection state ('disconnected', 'connected', 'connecting', etc.)
 */
const getConnectionStatus = () => {
  return mongoose.connection.readyState;
};

/**
 * Check if currently connected to MongoDB
 * @returns {Boolean} True if connected
 */
const isConnected = () => {
  return mongoose.connection.readyState === 1;
};

/**
 * Disconnect from MongoDB
 * @returns {Promise<void>} Resolves when disconnected
 */
const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    console.log('✅ MongoDB disconnected successfully');
  } catch (error) {
    console.error('❌ Error disconnecting from MongoDB:', error.message);
    throw error;
  }
};

/**
 * Handle MongoDB connection events
 * These events help monitor connection health
 */
mongoose.connection.on('connected', () => {
  console.log('📡 MongoDB: Connection established');
});

mongoose.connection.on('error', (err) => {
  console.error('📡 MongoDB: Connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('📡 MongoDB: Connection lost');
});

mongoose.connection.on('reconnected', () => {
  console.log('📡 MongoDB: Reconnected successfully');
});

// Handle application termination - close MongoDB connection
process.on('SIGINT', async () => {
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await disconnectDB();
  process.exit(0);
});

// Export all functions
module.exports = {
  connectDB,
  disconnectDB,
  getConnectionStatus,
  isConnected,
  mongoose // Export mongoose for model creation
};

