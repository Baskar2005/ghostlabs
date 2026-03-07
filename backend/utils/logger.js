/**
 * Logger Utility
 * ========================================
 * Simple logging utility for the application.
 * Provides consistent logging across all modules.
 */

const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
};

const currentLevel = LOG_LEVELS[process.env.LOG_LEVEL] || LOG_LEVELS.info;

/**
 * Format log message with timestamp
 * @param {string} level - Log level
 * @param {string} message - Log message
 * @returns {string} Formatted log message
 */
const formatMessage = (level, message) => {
  const timestamp = new Date().toISOString();
  return `[${timestamp}] [${level.toUpperCase()}] ${message}`;
};

/**
 * Log error messages
 * @param {string} message - Error message to log
 */
const error = (message) => {
  if (currentLevel >= LOG_LEVELS.error) {
    console.error(formatMessage('error', message));
  }
};

/**
 * Log warning messages
 * @param {string} message - Warning message to log
 */
const warn = (message) => {
  if (currentLevel >= LOG_LEVELS.warn) {
    console.warn(formatMessage('warn', message));
  }
};

/**
 * Log info messages
 * @param {string} message - Info message to log
 */
const info = (message) => {
  if (currentLevel >= LOG_LEVELS.info) {
    console.log(formatMessage('info', message));
  }
};

/**
 * Log debug messages
 * @param {string} message - Debug message to log
 */
const debug = (message) => {
  if (currentLevel >= LOG_LEVELS.debug) {
    console.log(formatMessage('debug', message));
  }
};

module.exports = {
  error,
  warn,
  info,
  debug
};

