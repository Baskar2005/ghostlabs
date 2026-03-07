/**
 * API Routes Configuration
 * ========================================
 * Defines all REST API routes and maps them to controllers.
 * Uses Express Router for modular route definitions.
 */

const express = require('express');
const router = express.Router();

// Import controller
const SkinAnalysisController = require('../controllers/SkinAnalysisController');

// Import middleware
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * ========================================
 * ROUTES
 * ========================================
 */

// --------------------
// Health Check Routes
// --------------------

/**
 * GET /api/health
 * Health check endpoint to verify service status
 */
router.get('/health', asyncHandler(SkinAnalysisController.healthCheck));


// --------------------
// Skin Analysis Routes
// --------------------

/**
 * POST /api/analyze-product
 * Analyze a cosmetic product's ingredient list for compatibility
 * with a given skin condition and return detailed summary.
 */
router.post(
  '/analyze-product',
  asyncHandler(SkinAnalysisController.analyzeProduct)
);


/**
 * POST /api/analyze-skin
 * 
 * Analyze a skin image to detect conditions
 * Accepts: multipart/form-data with 'image' field
 * Returns: detected condition and confidence score
 */
router.post(
  '/analyze-skin',
  // Set upload start time for performance tracking
  (req, res, next) => {
    req.uploadStartTime = Date.now();
    next();
  },
  asyncHandler(SkinAnalysisController.analyzeSkin)
);


// --------------------
// Recommendation Routes
// --------------------

/**
 * GET /api/recommendations/:condition
 * 
 * Get recommended ingredients for a skin condition
 * Parameters:
 *   - condition: skin condition (e.g., "acne", "dry-skin")
 * Query params:
 *   - limit: max results (default: 20)
 *   - category: filter by ingredient category
 */
router.get(
  '/recommendations/:condition',
  asyncHandler(SkinAnalysisController.getRecommendations)
);

/**
 * GET /api/search
 * 
 * Search ingredients by name or benefit
 * Query params:
 *   - q: search query (required)
 *   - limit: max results (default: 20)
 */
router.get(
  '/search',
  asyncHandler(SkinAnalysisController.searchIngredients)
);

/**
 * GET /api/ingredient/:name
 * 
 * Get detailed information about a specific ingredient
 * Parameters:
 *   - name: ingredient name
 */
router.get(
  '/ingredient/:name',
  asyncHandler(SkinAnalysisController.getIngredientDetails)
);


// --------------------
// Safety Filter Routes
// --------------------

/**
 * POST /api/safety-filter
 * 
 * Filter ingredients by safety criteria
 * Body:
 *   - ingredients: array of ingredient names
 * Query params:
 *   - strict: strict mode (default: true)
 *   - minRating: minimum safety rating (default: 3)
 */
router.post(
  '/safety-filter',
  asyncHandler(SkinAnalysisController.filterBySafety)
);


// --------------------
// Export Routes
// ====================

module.exports = router;

