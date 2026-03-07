/**
 * Python API Service
 * ========================================
 * Service to communicate with the Python TensorFlow AI service.
 * Handles image forwarding and prediction requests.
 * 
 * The Python service is expected to:
 * - Accept multipart image uploads
 * - Process image through TensorFlow model
 * - Return skin condition prediction with confidence score
 */

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

/**
 * Get the correct MIME type based on file extension
 * @param {string} filename - Original filename
 * @param {string} defaultMimetype - Default MIME type from upload
 * @returns {string} Corrected MIME type
 */
const getMimeType = (filename, defaultMimetype) => {
  const ext = path.extname(filename).toLowerCase();
  const mimeMap = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif'
  };
  
  // If we have a mapping for this extension, use it
  if (mimeMap[ext]) {
    return mimeMap[ext];
  }
  
  // If default is image/*, map to jpeg
  if (defaultMimetype === 'image/*') {
    return 'image/jpeg';
  }
  
  // Return default or fallback to jpeg
  return defaultMimetype || 'image/jpeg';
};

/**
 * Python API Service Configuration
 */
const config = {
  // Base URL for Python AI service
  baseURL: process.env.PYTHON_API_URL || 'http://localhost:8000',
  
  // Endpoints
  endpoints: {
    predict: process.env.PYTHON_PREDICT_ENDPOINT || '/predict',
    health: process.env.PYTHON_HEALTH_ENDPOINT || '/health'
  },
  
  // AI Confidence threshold (0-1)
  // Only return results above this threshold
  confidenceThreshold: parseFloat(process.env.AI_CONFIDENCE_THRESHOLD) || 0.75,
  
  // Request timeout (ms)
  timeout: parseInt(process.env.AI_SERVICE_TIMEOUT) || 30000
};

/**
 * Check if the Python AI service is healthy
 * @returns {Promise<boolean>} True if service is healthy
 */
const checkHealth = async () => {
  try {
    const response = await axios.get(
      `${config.baseURL}${config.endpoints.health}`,
      { timeout: 5000 }
    );
    return response.status === 200;
  } catch (error) {
    console.warn('⚠️ AI Service health check failed:', error.message);
    return false;
  }
};

/**
 * Send image to Python AI service for skin analysis
 * @param {Object} imageFile - Multer uploaded file object
 * @returns {Promise<Object>} Prediction result
 * @throws {Error} If prediction fails
 */
const analyzeSkin = async (imageFile) => {
  try {
    // Validate input
    if (!imageFile) {
      throw new Error('No image file provided');
    }

    if (!imageFile.path) {
      throw new Error('Image file path is missing');
    }

    // Verify file exists
    if (!fs.existsSync(imageFile.path)) {
      throw new Error(`Image file not found: ${imageFile.path}`);
    }

    console.log('🔄 Sending image to AI service:', imageFile.originalname);
    console.log('   File path:', imageFile.path);
    console.log('   File size:', imageFile.size, 'bytes');

    // Get corrected MIME type
    const mimeType = getMimeType(imageFile.originalname, imageFile.mimetype);
    console.log('   MIME Type:', mimeType);

    // Create form data for multipart upload
    const formData = new FormData();
    
    // Add the image file with correct MIME type
    formData.append(
      'file',
      fs.createReadStream(imageFile.path),
      {
        filename: imageFile.originalname,
        contentType: mimeType
      }
    );

    // Make request to Python service
    const response = await axios.post(
      `${config.baseURL}${config.endpoints.predict}`,
      formData, {
        headers: {
          ...formData.getHeaders()
        },
        timeout: config.timeout,
        // Increase max content length for image uploads
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      }
    );

    console.log('✅ AI Service response received');

    // Process the response
    const prediction = processPrediction(response.data);

    return prediction;

  } catch (error) {
    // Handle specific error types
    if (error.code === 'ECONNREFUSED') {
      throw new Error('AI service is not running. Please start the Python service.');
    }

    if (error.response) {
      // AI service returned an error
      const status = error.response.status;
      const message = error.response.data?.message || error.response.data?.error || 'Unknown error';
      throw new Error(`AI service error (${status}): ${message}`);
    }

    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
      throw new Error('AI service request timed out. The image may be too large or the service is busy.');
    }

    // Re-throw other errors
    throw error;
  }
};

/**
 * Process the prediction response from AI service
 * Applies confidence threshold and formats output
 * @param {Object} responseData - Raw response from AI service
 * @returns {Object} Processed prediction
 */
const processPrediction = (responseData) => {
  // Handle different response formats
  let condition = null;
  let confidence = 0;

  // Format 1: { condition: "...", confidence: 0.88 }
  if (responseData.condition !== undefined) {
    condition = responseData.condition;
    confidence = parseFloat(responseData.confidence);
  }
  // Format 2: { prediction: { label: "...", score: 0.88 } }
  else if (responseData.prediction) {
    condition = responseData.prediction.label || responseData.prediction.class;
    confidence = parseFloat(responseData.prediction.score || responseData.prediction.confidence);
  }
  // Format 3: { result: "...", probability: 0.88 }
  else if (responseData.result !== undefined) {
    condition = responseData.result;
    confidence = parseFloat(responseData.probability);
  }
  // Format 4: Array format [{ class: "...", probability: 0.88 }]
  else if (Array.isArray(responseData) && responseData.length > 0) {
    const topResult = responseData[0];
    condition = topResult.class || topResult.label;
    confidence = parseFloat(topResult.probability || topResult.confidence);
  }

  // Validate extracted values
  if (!condition) {
    return {
      condition: 'Unclassified',
      confidence: 0,
      meetsThreshold: false,
      message: 'No valid prediction returned from AI service'
    };
  }

  // Check if confidence meets threshold
  const meetsThreshold = confidence >= config.confidenceThreshold;

  // Apply threshold logic
  // If below threshold, return "Unclassified"
  const finalCondition = meetsThreshold ? condition : 'Unclassified';
  const finalConfidence = meetsThreshold ? confidence : confidence; // Keep original confidence for display

  console.log('📊 Prediction Result:');
  console.log('   Condition:', condition);
  console.log('   Confidence:', (confidence * 100).toFixed(2) + '%');
  console.log('   Threshold:', (config.confidenceThreshold * 100).toFixed(0) + '%');
  console.log('   Meets Threshold:', meetsThreshold);

  return {
    condition: finalCondition,
    confidence: Math.round(finalConfidence * 100) / 100, // Round to 2 decimal places
    rawConfidence: confidence,
    meetsThreshold,
    threshold: config.confidenceThreshold,
    message: meetsThreshold 
      ? `Successfully classified as ${condition}`
      : `Confidence below ${config.confidenceThreshold * 100}% threshold - classified as Unclassified`
  };
};

/**
 * Analyze skin with retry logic
 * @param {Object} imageFile - Multer uploaded file object
 * @param {number} maxRetries - Maximum number of retry attempts
 * @returns {Promise<Object>} Prediction result
 */
const analyzeSkinWithRetry = async (imageFile, maxRetries = 3) => {
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🔄 Attempt ${attempt} of ${maxRetries}`);
      return await analyzeSkin(imageFile);
    } catch (error) {
      lastError = error;
      console.warn(`⚠️ Attempt ${attempt} failed:`, error.message);
      
      // Don't retry on certain errors
      if (error.message.includes('not running') || 
          error.message.includes('not found')) {
        throw error;
      }
      
      // Wait before retrying
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  }

  throw lastError;
};

/**
 * Get supported skin conditions
 * Returns list of conditions the AI model can detect
 * @returns {Promise<Array<string>>} List of supported conditions
 */
const getSupportedConditions = async () => {
  try {
    const response = await axios.get(
      `${config.baseURL}/conditions`,
      { timeout: 5000 }
    );
    return response.data.conditions || [];
  } catch (error) {
    console.warn('⚠️ Could not fetch supported conditions:', error.message);
    // Return default conditions
    return [
      'Acne',
      'Dry Skin',
      'Oily Skin',
      'Aging',
      'Sensitive Skin',
      'Eczema',
      'Psoriasis',
      'Rosacea',
      'Dark Spots',
      'Wrinkles'
    ];
  }
};

/**
 * Clean up temporary image files
 * @param {string} filePath - Path to file to delete
 * @returns {Promise<void>}
 */
const cleanupFile = async (filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
      console.log('🗑️ Cleaned up temporary file:', filePath);
    }
  } catch (error) {
    console.warn('⚠️ Failed to cleanup file:', filePath, error.message);
  }
};

// Export all functions
module.exports = {
  // Configuration
  config,
  
  // Functions
  checkHealth,
  analyzeSkin,
  analyzeSkinWithRetry,
  getSupportedConditions,
  cleanupFile
};

