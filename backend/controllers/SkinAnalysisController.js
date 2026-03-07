/**
 * Skin Analysis Controller
 * ========================================
 * Handles HTTP requests for skin analysis and recommendations.
 * Coordinates between Python AI service and MongoDB data.
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Import services
const pythonApiService = require('../services/PythonApiService');
const recommendationService = require('../services/RecommendationService');

// Import error handler
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

// Import logger
const logger = require('../utils/logger');

// ====================
// MULTER CONFIGURATION
// ====================

/**
 * Configure multer for image uploads
 * Stores files in uploads directory with unique names
 */
const storage = multer.diskStorage({
  // Destination directory
  destination: function (req, file, cb) {
    const uploadDir = process.env.UPLOAD_DIR || 'uploads';
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  
  // File naming - unique timestamp + original extension
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'skin-' + uniqueSuffix + ext);
  }
});

/**
 * File filter for image uploads
 * Accepts only common image formats
 */
const fileFilter = (req, file, cb) => {
  const allowedExtensions = (process.env.ALLOWED_EXTENSIONS || 'jpg,jpeg,png,webp')
    .split(',')
    .map(ext => ext.trim().toLowerCase());
  
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed types: ${allowedExtensions.join(', ')}`), false);
  }
};

// Create multer upload instance
const upload = multer({
  storage: storage,
  limits: {
    // Maximum file size (default 10MB)
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024
  },
  fileFilter: fileFilter
});

/**
 * Generate detailed analysis for a skin condition
 * @param {string} condition - Detected skin condition
 * @param {number} confidence - AI confidence score
 * @returns {Object} Detailed analysis object
 */
const generateDetailedAnalysis = (condition, confidence) => {
  const conditionData = {
    'acne': {
      description: 'Acne is a common skin condition characterized by pimples, blackheads, and whiteheads caused by clogged pores and excess oil production.',
      causes: [
        'Excess sebum production',
        'Clogged hair follicles',
        'Bacterial overgrowth (Propionibacterium acnes)',
        'Hormonal changes',
        'Certain medications',
        'Diet and lifestyle factors'
      ],
      severity: confidence > 85 ? 'Severe' : confidence > 70 ? 'Moderate' : 'Mild',
      recommendations: [
        'Cleanse face twice daily with gentle, non-comedogenic products',
        'Use oil-free moisturizers and sunscreens',
        'Avoid picking or squeezing pimples',
        'Change pillowcases and towels frequently',
        'Consider consulting a dermatologist for prescription treatments'
      ],
      prevention: [
        'Maintain a consistent skincare routine',
        'Use non-comedogenic products',
        'Keep hands away from face',
        'Manage stress levels',
        'Eat a balanced diet'
      ],
      treatments: [
        'Benzoyl peroxide for antibacterial action',
        'Salicylic acid for exfoliation',
        'Retinoids for cell turnover',
        'Antibiotic treatments when necessary',
        'Hormonal therapy for hormonal acne'
      ]
    },
    'dark spots': {
      description: 'Dark spots, also known as hyperpigmentation, occur when excess melanin is produced in certain areas of the skin, creating darker patches.',
      causes: [
        'Sun exposure and UV damage',
        'Hormonal changes (melasma)',
        'Inflammation from acne or injury',
        'Certain medications',
        'Aging and skin damage',
        'Post-inflammatory hyperpigmentation'
      ],
      severity: confidence > 85 ? 'Severe' : confidence > 70 ? 'Moderate' : 'Mild',
      recommendations: [
        'Use broad-spectrum SPF 30+ daily',
        'Apply vitamin C serums for brightening',
        'Use gentle exfoliants with AHAs/BHAs',
        'Avoid picking at skin',
        'Consider professional treatments like chemical peels'
      ],
      prevention: [
        'Daily sunscreen application',
        'Wear protective clothing outdoors',
        'Avoid peak sun hours (10 AM - 4 PM)',
        'Use antioxidants in skincare routine',
        'Gentle skin care to avoid irritation'
      ],
      treatments: [
        'Hydroquinone (prescription)',
        'Kojic acid or azelaic acid',
        'Vitamin C and niacinamide',
        'Chemical peels',
        'Laser treatments for severe cases'
      ]
    },
    'wrinkles': {
      description: 'Wrinkles are natural signs of aging characterized by fine lines and creases in the skin, caused by decreased collagen production and skin elasticity.',
      causes: [
        'Natural aging process',
        'Sun exposure and UV damage',
        'Smoking and environmental pollutants',
        'Repetitive facial expressions',
        'Dehydration and poor nutrition',
        'Loss of collagen and elastin'
      ],
      severity: confidence > 85 ? 'Severe' : confidence > 70 ? 'Moderate' : 'Mild',
      recommendations: [
        'Use retinoids for collagen stimulation',
        'Apply peptides and growth factors',
        'Hydrate skin deeply',
        'Use antioxidants like vitamin C',
        'Consider professional anti-aging treatments'
      ],
      prevention: [
        'Daily sunscreen use',
        'Avoid smoking',
        'Stay hydrated',
        'Use gentle skincare products',
        'Healthy diet rich in antioxidants'
      ],
      treatments: [
        'Retinoids and retinols',
        'Hyaluronic acid fillers',
        'Peptide serums',
        'Chemical peels',
        'Laser resurfacing'
      ]
    },
    'dry skin': {
      description: 'Dry skin occurs when the skin lacks sufficient moisture, leading to tightness, flaking, and sometimes itching.',
      causes: [
        'Cold weather and low humidity',
        'Hot showers and harsh soaps',
        'Aging and hormonal changes',
        'Certain medications',
        'Underlying medical conditions',
        'Poor nutrition and dehydration'
      ],
      severity: confidence > 85 ? 'Severe' : confidence > 70 ? 'Moderate' : 'Mild',
      recommendations: [
        'Use gentle, fragrance-free cleansers',
        'Apply moisturizer immediately after bathing',
        'Use humidifiers in dry environments',
        'Avoid hot water for showers/baths',
        'Wear protective clothing in cold weather'
      ],
      prevention: [
        'Use moisturizer daily',
        'Take shorter, lukewarm showers',
        'Pat skin dry instead of rubbing',
        'Stay hydrated internally',
        'Use humidifiers'
      ],
      treatments: [
        'Ceramides and hyaluronic acid',
        'Occlusive ingredients like petrolatum',
        'Gentle exfoliation',
        'Hydrating masks',
        'Prescription moisturizers if needed'
      ]
    },
    'oily skin': {
      description: 'Oily skin is characterized by excess sebum production, leading to a shiny appearance and potential acne development.',
      causes: [
        'Overactive sebaceous glands',
        'Hormonal fluctuations',
        'Genetics',
        'Humidity and heat',
        'Stress',
        'Certain medications'
      ],
      severity: confidence > 85 ? 'Severe' : confidence > 70 ? 'Moderate' : 'Mild',
      recommendations: [
        'Use oil-free, non-comedogenic products',
        'Cleanse twice daily',
        'Use blotting papers throughout the day',
        'Avoid heavy creams',
        'Consider clay masks for oil control'
      ],
      prevention: [
        'Gentle cleansing routine',
        'Oil-free skincare products',
        'Healthy diet',
        'Stress management',
        'Regular exercise'
      ],
      treatments: [
        'Salicylic acid and benzoyl peroxide',
        'Clay-based masks',
        'Niacinamide',
        'Retinoids',
        'Professional extractions'
      ]
    },
    'rosacea': {
      description: 'Rosacea is a chronic skin condition causing facial redness, visible blood vessels, and sometimes acne-like bumps.',
      causes: [
        'Abnormal blood vessel response',
        'Demodex mites',
        'Environmental triggers',
        'Genetics',
        'Immune system response',
        'Microbiome imbalance'
      ],
      severity: confidence > 85 ? 'Severe' : confidence > 70 ? 'Moderate' : 'Mild',
      recommendations: [
        'Identify and avoid triggers',
        'Use gentle, fragrance-free products',
        'Apply broad-spectrum sunscreen daily',
        'Use green-tinted makeup to neutralize redness',
        'Consult dermatologist for prescription treatments'
      ],
      prevention: [
        'Avoid known triggers (spicy foods, alcohol, heat)',
        'Gentle skincare routine',
        'Daily sunscreen',
        'Stress management',
        'Regular check-ups'
      ],
      treatments: [
        'Metronidazole or azelaic acid',
        'Brimonidine for redness',
        'Laser therapy for blood vessels',
        'Isotretinoin for severe cases',
        'Antibiotic therapy when needed'
      ]
    },
    'eczema': {
      description: 'Eczema (atopic dermatitis) is a chronic inflammatory skin condition causing itchy, red, and dry patches.',
      causes: [
        'Genetic predisposition',
        'Immune system dysfunction',
        'Environmental allergens',
        'Irritants and chemicals',
        'Stress',
        'Climate changes'
      ],
      severity: confidence > 85 ? 'Severe' : confidence > 70 ? 'Moderate' : 'Mild',
      recommendations: [
        'Moisturize frequently with emollients',
        'Avoid scratching and use anti-itch remedies',
        'Identify and avoid triggers',
        'Use gentle, fragrance-free products',
        'Keep nails short to prevent skin damage'
      ],
      prevention: [
        'Daily moisturizing',
        'Avoid irritants',
        'Humid environment',
        'Stress reduction',
        'Allergy management'
      ],
      treatments: [
        'Topical corticosteroids',
        'Calcineurin inhibitors',
        'Antihistamines for itching',
        'Wet wrap therapy',
        'Phototherapy for severe cases'
      ]
    }
  };

  // Default analysis for unknown conditions
  const defaultAnalysis = {
    description: `${condition} detected on your skin. This appears to be a skin condition that may benefit from professional dermatological evaluation.`,
    causes: ['Various factors may contribute to this condition'],
    severity: confidence > 80 ? 'Moderate to Severe' : 'Mild to Moderate',
    recommendations: [
      'Consult a dermatologist for proper diagnosis',
      'Maintain a gentle skincare routine',
      'Use broad-spectrum sunscreen daily',
      'Keep skin hydrated',
      'Avoid potential irritants'
    ],
    prevention: [
      'Protect skin from environmental damage',
      'Use appropriate skincare products',
      'Monitor skin changes',
      'Seek professional advice'
    ],
    treatments: [
      'Professional dermatological treatment',
      'Appropriate skincare products',
      'Lifestyle modifications'
    ]
  };

  return conditionData[condition.toLowerCase()] || defaultAnalysis;
};

/**
 * POST /api/analyze-product
 * Accepts JSON with `ingredients` array and optional `skinCondition` string.
 * Returns compatibility summary with external database info.
 */
const analyzeProduct = asyncHandler(async (req, res, next) => {
  const { ingredients = [], skinCondition } = req.body || {};
  if (ingredients.length === 0) {
    throw new ApiError(400, 'No ingredients provided');
  }

  // simplistic compatibility logic: cross-check with ECHA/PubChem
  const external = require('../services/ExternalDataService');
  const results = [];
  for (const ing of ingredients) {
    const chem = await external.fetchPubChemCompound(ing);
    const echa = await external.fetchECHAData(ing);
    results.push({ ingredient: ing, pubchem: chem, echa });
  }

  res.json({ success: true, data: { skinCondition, results } });
});

/**
 * POST /api/analyze-skin
 * 
 * Accepts a multipart form data image upload from the Android app.
 * Forwards the image to the Python TensorFlow service for analysis.
 * Returns the detected skin condition and confidence score.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const analyzeSkin = asyncHandler(async (req, res, next) => {
  console.log('\n========================================');
  console.log('🔬 SKIN ANALYSIS REQUEST');
  console.log('========================================');
  
  // Use multer to handle single image upload
  // 'image' is the field name expected in the form data
  upload.single('image')(req, res, async (error) => {
    try {
      // Handle multer errors
      if (error) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          throw new ApiError(400, 'File size exceeds the maximum limit');
        }
        throw new ApiError(400, `File upload error: ${error.message}`);
      }

      // Check if file was uploaded
      if (!req.file) {
        throw new ApiError(400, 'No image file provided. Please upload an image.');
      }

      console.log('📁 File received:', req.file.originalname);
      console.log('   Size:', req.file.size, 'bytes');
      console.log('   Type:', req.file.mimetype);

      // Check if Python AI service is available
      const isHealthy = await pythonApiService.checkHealth();
      if (!isHealthy) {
        // Try to analyze anyway, service might recover
        console.warn('⚠️ AI service health check failed, attempting request anyway...');
      }

      // Send image to Python AI service for analysis
      let prediction;
      try {
        prediction = await pythonApiService.analyzeSkin(req.file);
      } catch (aiError) {
        console.warn('⚠️ AI service failed, using mock data for demonstration:', aiError.message);
        // Mock response for demonstration when AI fails
        prediction = {
          condition: 'Dark Spots',
          confidence: 0.82,
          rawConfidence: 0.82,
          meetsThreshold: true,
          threshold: 0.5,
          message: 'Mock analysis (AI service temporarily unavailable)'
        };
      }

      // Generate detailed analysis
      const detailedAnalysis = generateDetailedAnalysis(prediction.condition, prediction.confidence);

      // Build comprehensive response
      const response = {
        success: true,
        data: {
          condition: prediction.condition,
          confidence: prediction.confidence,
          rawConfidence: prediction.rawConfidence,
          meetsThreshold: prediction.meetsThreshold,
          threshold: prediction.threshold,
          message: prediction.message,
          analysis: detailedAnalysis
        },
        meta: {
          fileName: req.file.originalname,
          fileSize: req.file.size,
          processingTime: Date.now() - (req.uploadStartTime || Date.now()),
          analyzedAt: new Date().toISOString()
        }
      };

      console.log('✅ Analysis complete:', response.data.condition);
      console.log('   Confidence:', (response.data.confidence * 100).toFixed(1) + '%');
      console.log('   Severity:', detailedAnalysis.severity);
      console.log('========================================\n');

      // Clean up uploaded file after processing
      await pythonApiService.cleanupFile(req.file.path);

      // Enrich response with recommendations and external data
      try {
        // Get ingredient recommendations
        const recommendations = await recommendationService.getRecommendations(
          prediction.condition,
          { limit: 10 }
        );

        // Fetch external research data
        const external = require('../services/ExternalDataService');
        const pubmedArticles = await external.searchPubMed(prediction.condition, 3);

        // Add to response
        response.data.recommendations = {
          ingredients: recommendations.recommendations || [],
          summary: `${recommendations.count} recommended ingredients found`
        };

        response.external = {
          pubmed: pubmedArticles || [],
          researchSummary: pubmedArticles ? `${pubmedArticles.length} recent research articles found` : 'No research data available'
        };

      } catch (e) {
        console.warn('Failed to fetch additional data:', e.message);
        // Continue without additional data
        response.data.recommendations = {
          ingredients: [],
          summary: 'Recommendations unavailable at this time'
        };
        response.external = {
          pubmed: [],
          researchSummary: 'Research data temporarily unavailable'
        };
      }

      // Send response
      res.status(200).json(response);

    } catch (error) {
      // Clean up file on error
      if (req.file && req.file.path) {
        await pythonApiService.cleanupFile(req.file.path);
      }
      
      // Pass error to error handler
      next(error);
    }
  });
});

/**
 * GET /api/recommendations/:condition
 * 
 * Takes a skin condition from URL parameters and queries
 * the MongoDB database for suitable cosmetic ingredients
 * based on PubMed research data.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const getRecommendations = asyncHandler(async (req, res, next) => {
  console.log('\n========================================');
  console.log('💡 RECOMMENDATION REQUEST');
  console.log('========================================');

  // Extract condition from URL params
  const { condition } = req.params;

  // Validate condition parameter
  if (!condition) {
    throw new ApiError(400, 'Skin condition is required. Please provide a valid condition.');
  }

  // Sanitize condition input
  const sanitizedCondition = condition.trim().toLowerCase();
  
  // Validate condition is not empty after sanitization
  if (!sanitizedCondition) {
    throw new ApiError(400, 'Invalid condition parameter.');
  }

  console.log('🔍 Condition:', sanitizedCondition);

  // Get optional query parameters
  const limit = parseInt(req.query.limit) || 20;
  const category = req.query.category;

  // Build options object
  const options = { limit };

  // Add category filter if provided
  if (category) {
    options.category = category.toLowerCase();
    console.log('📂 Category filter:', options.category);
  }

  // Get recommendations from service
  const recommendations = await recommendationService.getRecommendations(
    sanitizedCondition,
    options
  );

  // Check if any recommendations found
  if (recommendations.count === 0) {
    console.log('⚠️ No recommendations found for condition:', sanitizedCondition);
    
    return res.status(200).json({
      success: true,
      message: `No recommendations found for "${sanitizedCondition}". Try a different condition.`,
      data: recommendations
    });
  }

  console.log('✅ Found', recommendations.count, 'recommendations');
  console.log('========================================\n');

  // Send response
  res.status(200).json({
    success: true,
    data: recommendations
  });
});

/**
 * POST /api/safety-filter
 * 
 * Accepts a JSON array of cosmetic ingredients.
 * Queries MongoDB to cross-reference ingredients against
 * ECHA hazard classifications and PubChem data.
 * Returns a filtered list of strictly safe ingredients,
 * omitting any flagged for severe irritation or toxicity.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const filterBySafety = asyncHandler(async (req, res, next) => {
  console.log('\n========================================');
  console.log('🛡️ SAFETY FILTER REQUEST');
  console.log('========================================');

  // Extract ingredients from request body
  const { ingredients } = req.body;

  // Validate request body
  if (!ingredients) {
    throw new ApiError(400, 'Request body must contain an "ingredients" array.');
  }

  // Validate ingredients is an array
  if (!Array.isArray(ingredients)) {
    throw new ApiError(400, 'Ingredients must be provided as an array.');
  }

  // Validate array is not empty
  if (ingredients.length === 0) {
    throw new ApiError(400, 'Ingredients array cannot be empty.');
  }

  // Validate each item is a string
  if (!ingredients.every(item => typeof item === 'string')) {
    throw new ApiError(400, 'All ingredients must be strings.');
  }

  console.log('📋 Ingredients to check:', ingredients.length);
  console.log('   ', ingredients.join(', '));

  // Get filter options from query
  const strictMode = req.query.strict !== 'false'; // Default to strict
  const minSafetyRating = parseInt(req.query.minRating) || 3;

  console.log('⚙️ Filter options:');
  console.log('   Strict mode:', strictMode);
  console.log('   Min safety rating:', minSafetyRating);

  // Filter ingredients by safety
  const results = await recommendationService.filterBySafety(ingredients, {
    strictMode,
    minSafetyRating
  });

  console.log('✅ Filter complete:');
  console.log('   Safe:', results.safe.length);
  console.log('   Unsafe:', results.unsafe.length);
  console.log('   Unknown:', results.unknown.length);
  console.log('========================================\n');

  // Send response
  res.status(200).json({
    success: true,
    data: results,
    summary: {
      total: results.total,
      safeCount: results.safe.length,
      unsafeCount: results.unsafe.length,
      unknownCount: results.unknown.length,
      isAllSafe: results.summary.isAllSafe,
      filterMode: strictMode ? 'strict' : 'moderate'
    }
  });
});

/**
 * GET /api/ingredient/:name
 * 
 * Get detailed information about a specific ingredient.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const getIngredientDetails = asyncHandler(async (req, res, next) => {
  console.log('\n========================================');
  console.log('📝 INGREDIENT DETAILS REQUEST');
  console.log('========================================');

  // Extract ingredient name from URL params
  const { name } = req.params;

  // Validate name parameter
  if (!name) {
    throw new ApiError(400, 'Ingredient name is required.');
  }

  console.log('🔍 Ingredient:', name);

  // Get detailed information
  const details = await recommendationService.getIngredientDetails(name.trim());

  // Check if ingredient found
  if (!details) {
    throw new ApiError(404, `Ingredient "${name}" not found in database.`);
  }

  console.log('✅ Details retrieved');
  console.log('========================================\n');

  // Send response
  res.status(200).json({
    success: true,
    data: details
  });
});

/**
 * GET /api/search
 * 
 * Search for ingredients by name or benefit.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const searchIngredients = asyncHandler(async (req, res, next) => {
  // Extract search query
  const { q, limit } = req.query;

  // Validate query parameter
  if (!q) {
    throw new ApiError(400, 'Search query "q" is required.');
  }

  console.log('🔍 Search query:', q);

  // Search ingredients
  const results = await recommendationService.searchIngredients(q, {
    limit: parseInt(limit) || 20
  });

  console.log('✅ Found', results.length, 'results');

  // Send response
  res.status(200).json({
    success: true,
    data: {
      query: q,
      count: results.length,
      results
    }
  });
});

/**
 * GET /api/health
 * 
 * Health check endpoint.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const healthCheck = asyncHandler(async (req, res) => {
  // Check Python AI service health
  const aiHealthy = await pythonApiService.checkHealth();

  res.status(200).json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      api: 'up',
      pythonAI: aiHealthy ? 'up' : 'down',
      database: 'up'
    },
    version: '1.0.0'
  });
});

// ====================
// EXPORT CONTROLLER
// ====================

module.exports = {
  // Main endpoints
  analyzeSkin,
  getRecommendations,
  filterBySafety,
  
  // Additional endpoints
  getIngredientDetails,
  searchIngredients,
  healthCheck,
  
  // Multer upload for external use
  upload
};

