/**
 * Recommendation Service
 * ========================================
 * Service to query MongoDB for ingredient recommendations
 * based on skin conditions and safety data.
 * 
 * Data Sources:
 * - Ingredients collection (INCI names, categories)
 * - PubMedBenefit collection (benefits research)
 * - ECHASafety collection (safety/hazard data)
 */

const Ingredient = require('../models/Ingredient');
const ECHASafety = require('../models/ECHASafety');
const PubMedBenefit = require('../models/PubMedBenefit');

/**
 * Get recommended ingredients for a skin condition
 * @param {string} condition - Skin condition to find ingredients for
 * @param {Object} options - Query options
 * @returns {Promise<Array>} Array of recommended ingredients
 */
const getRecommendations = async (condition, options = {}) => {
  try {
    // Validate input
    if (!condition) {
      throw new Error('Condition is required');
    }

    const normalizedCondition = condition.toLowerCase().trim();
    
    console.log('🔍 Finding ingredients for condition:', normalizedCondition);

    // Build query
    const query = {
      conditions: normalizedCondition,
      safetyRating: { $gte: 3 } // Only include safe ingredients
    };

    // Execute query with options
    let ingredients = await Ingredient.find(query)
      .populate('pubmedBenefits')
      .sort({ safetyRating: -1 })
      .limit(options.limit || 50);

    // If no results, try broader search
    if (ingredients.length === 0) {
      console.log('⚠️ No direct matches, trying broader search...');
      
      // Try finding ingredients that might help
      ingredients = await findBroaderMatches(normalizedCondition, options);
    }

    // Transform results
    const recommendations = ingredients.map(ingredient => transformIngredient(ingredient));

    console.log(`✅ Found ${recommendations.length} recommendations`);

    return {
      condition: normalizedCondition,
      count: recommendations.length,
      recommendations
    };

  } catch (error) {
    console.error('❌ Error in getRecommendations:', error.message);
    throw error;
  }
};

/**
 * Find broader matches when direct matches aren't found
 * @param {string} condition - Skin condition
 * @param {Object} options - Query options
 * @returns {Promise<Array>} Array of ingredients
 */
const findBroaderMatches = async (condition, options) => {
  // Map common conditions to related terms
  const conditionMappings = {
    'acne': ['acne', 'oily', 'blemish', 'sebum'],
    'dry skin': ['dry', 'dehydrated', 'moisture'],
    'oily skin': ['oily', 'sebum', 'acne'],
    'aging': ['aging', 'wrinkle', 'fine lines', 'collagen'],
    'sensitive': ['sensitive', 'irritation', 'calming'],
    'eczema': ['eczema', 'inflammation', 'irritation'],
    'psoriasis': ['psoriasis', 'inflammation', 'scaling'],
    'rosacea': ['rosacea', 'redness', 'inflammation'],
    'dark spots': ['dark spots', 'hyperpigmentation', 'brightening'],
    'wrinkles': ['wrinkles', 'aging', 'fine lines']
  };

  // Find related conditions
  const relatedConditions = conditionMappings[condition] || [condition];

  // Search with OR for related conditions
  const query = {
    $or: relatedConditions.map(c => ({ conditions: c })),
    safetyRating: { $gte: 3 }
  };

  return Ingredient.find(query)
    .populate('pubmedBenefits')
    .sort({ safetyRating: -1 })
    .limit(options.limit || 50);
};

/**
 * Transform ingredient document to API response format
 * @param {Object} ingredient - Mongoose document
 * @returns {Object} Transformed ingredient
 */
const transformIngredient = (ingredient) => {
  const base = {
    // Basic info
    id: ingredient._id,
    inciName: ingredient.inciName,
    commonName: ingredient.commonName,
    category: ingredient.category,
    description: ingredient.description,
    
    // Classification
    isNatural: ingredient.isNatural,
    isVegan: ingredient.isVegan,
    crueltyFree: ingredient.crueltyFree,
    
    // Safety
    safetyRating: ingredient.safetyRating,
    safetyNotes: ingredient.safetyNotes,
    isGenerallySafe: ingredient.isGenerallySafe,
    
    // Benefits
    benefits: ingredient.benefits,
    conditions: ingredient.conditions,
    
    // Usage
    usage: ingredient.usage,
    typicalConcentration: ingredient.typicalConcentration,
    
    // Scientific data
    pubchemData: ingredient.pubchemData ? {
      molecularWeight: ingredient.pubchemData.molecularWeight,
      physicalState: ingredient.pubchemData.physicalState,
      solubility: ingredient.pubchemData.solubility
    } : null,
    
    // Reference
    dataSource: ingredient.dataSource
  };

  // Include PubMed benefits if populated
  if (ingredient.pubmedBenefits && ingredient.pubmedBenefits.length > 0) {
    base.research = ingredient.pubmedBenefits.map(benefit => ({
      pubmedId: benefit.pubmedId,
      title: benefit.title,
      studyType: benefit.studyType,
      isClinicalTrial: benefit.isClinicalTrial,
      efficacyRating: benefit.efficacyRating,
      keyFindings: benefit.keyFindings
    }));
  }

  return base;
};

/**
 * Filter ingredients by safety criteria
 * Cross-references with ECHA hazard classifications and PubChem data
 * @param {Array<string>} ingredients - Array of ingredient names
 * @param {Object} options - Filter options
 * @returns {Promise<Object>} Filtered ingredients with safety info
 */
const filterBySafety = async (ingredients, options = {}) => {
  try {
    // Validate input
    if (!ingredients || !Array.isArray(ingredients)) {
      throw new Error('Ingredients must be an array');
    }

    if (ingredients.length === 0) {
      return {
        total: 0,
        safe: [],
        unsafe: [],
        unknown: []
      };
    }

    console.log('🔍 Filtering', ingredients.length, 'ingredients for safety...');

    // Options
    const strictMode = options.strictMode !== false; // Default to strict
    const minSafetyRating = options.minSafetyRating || 3;
    
    // Hazard classifications to exclude in strict mode
    const excludeHazards = strictMode ? [
      'H300', // Fatal if swallowed
      'H301', // Toxic if swallowed
      'H302', // Harmful if swallowed
      'H310', // Fatal in contact with skin
      'H311', // Toxic in contact with skin
      'H312', // Harmful in contact with skin
      'H314', // Causes severe skin burns and eye damage
      'H315', // Causes skin irritation
      'H317', // May cause an allergic skin reaction
      'H318', // Causes serious eye damage
      'H319', // Causes serious eye irritation
      'H330', // Fatal if inhaled
      'H331', // Toxic if inhaled
      'H332', // Harmful if inhaled
      'H334', // May cause allergy or asthma symptoms
      'H340', // May cause genetic defects
      'H350', // May cause cancer
      'H351', // Suspected of causing cancer
      'H360', // May damage fertility or the unborn child
      'H361', // Suspected of damaging fertility
      'H370', // Causes damage to organs
      'H371', // May cause damage to organs
      'H372', // Causes damage to organs through prolonged exposure
      'H373', // May cause damage to organs through prolonged exposure
      // Category 1 & 2 classifications
      'Skin Corr. 1',
      'Skin Corr. 1A',
      'Skin Corr. 1B',
      'Skin Corr. 1C',
      'Eye Dam. 1',
      'Eye Irrit. 2',
      'Skin Sens. 1',
      'Skin Sens. 1A',
      'Skin Sens. 1B',
      'Acute Tox. 1',
      'Acute Tox. 2',
      'Carc. 1A',
      'Carc. 1B',
      'Carc. 2',
      'Muta. 1',
      'Muta. 2',
      'Repr. 1',
      'Repr. 2',
      'STOT SE 1',
      'STOT RE 1'
    ] : [
      // Less strict - only exclude severe hazards
      'H300',
      'H301',
      'H310',
      'H311',
      'H314',
      'H318',
      'H330',
      'H331',
      'H340',
      'H350',
      'H360'
    ];

    // Results arrays
    const safe = [];
    const unsafe = [];
    const unknown = [];

    // Process each ingredient
    for (const ingredientName of ingredients) {
      const result = await checkIngredientSafety(
        ingredientName.trim(),
        excludeHazards,
        minSafetyRating
      );

      if (result.status === 'safe') {
        safe.push(result.data);
      } else if (result.status === 'unsafe') {
        unsafe.push(result.data);
      } else {
        unknown.push(result.data);
      }
    }

    console.log('✅ Safety filter complete:');
    console.log(`   Safe: ${safe.length}`);
    console.log(`   Unsafe: ${unsafe.length}`);
    console.log(`   Unknown: ${unknown.length}`);

    return {
      total: ingredients.length,
      safe,
      unsafe,
      unknown,
      summary: {
        safeCount: safe.length,
        unsafeCount: unsafe.length,
        unknownCount: unknown.length,
        isAllSafe: unsafe.length === 0 && unknown.length === 0
      }
    };

  } catch (error) {
    console.error('❌ Error in filterBySafety:', error.message);
    throw error;
  }
};

/**
 * Check safety of a single ingredient
 * @param {string} ingredientName - Name of ingredient
 * @param {Array} excludeHazards - Hazard codes to exclude
 * @param {number} minSafetyRating - Minimum safety rating
 * @returns {Promise<Object>} Safety check result
 */
const checkIngredientSafety = async (ingredientName, excludeHazards, minSafetyRating) => {
  // First try to find in our Ingredient collection
  let ingredient = await Ingredient.findOne({
    $or: [
      { inciName: { $regex: new RegExp(`^${ingredientName}$`, 'i') } },
      { commonName: { $regex: new RegExp(`^${ingredientName}$`, 'i') } }
    ]
  });

  // Also check ECHA safety data
  let echaData = await ECHASafety.findOne({
    ingredientName: { $regex: new RegExp(`^${ingredientName}$`, 'i') }
  });

  // Determine safety status
  let isSafe = true;
  let reasons = [];
  let status = 'safe';

  // Check ingredient safety rating
  if (ingredient) {
    if (ingredient.safetyRating < minSafetyRating) {
      isSafe = false;
      reasons.push(`Low safety rating: ${ingredient.safetyRating}/5`);
    }

    // Check for severe ECHA classifications
    if (ingredient.echaData?.classifications) {
      const severeHazards = ingredient.echaData.classifications.filter(c =>
        excludeHazards.some(e => c.includes(e))
      );
      
      if (severeHazards.length > 0) {
        isSafe = false;
        reasons.push(`Hazardous classifications: ${severeHazards.join(', ')}`);
      }
    }
  }

  // Check ECHA data
  if (echaData) {
    if (echaData.signalWord === 'Danger') {
      isSafe = false;
      reasons.push('Danger signal word in ECHA classification');
    }

    // Check for severe hazard statements
    const severeHazards = echaData.hazardStatements?.filter(h =>
      h.severity >= 3 || excludeHazards.includes(h.code)
    ) || [];

    if (severeHazards.length > 0) {
      isSafe = false;
      reasons.push(`Severe hazard statements: ${severeHazards.map(h => h.code).join(', ')}`);
    }
  }

  // Set status
  if (!ingredient && !echaData) {
    status = 'unknown';
    reasons.push('No safety data available');
  } else if (!isSafe) {
    status = 'unsafe';
  }

  // Build result
  const result = {
    ingredient: ingredientName,
    status,
    reasons: reasons.length > 0 ? reasons : ['No safety concerns found'],
    safetyRating: ingredient?.safetyRating || null,
    dataSource: ingredient ? 'ingredient' : (echaData ? 'echa' : 'none')
  };

  // Add ECHA info if available
  if (echaData) {
    result.echaInfo = {
      signalWord: echaData.signalWord,
      classifications: echaData.classifications?.map(c => c.hazardCode || c),
      hazardStatements: echaData.hazardStatements?.map(h => h.code),
      sdsUrl: echaData.sdsUrl
    };
  }

  // Add PubChem info if available
  if (ingredient?.pubchemData) {
    result.pubchemInfo = {
      molecularWeight: ingredient.pubchemData.molecularWeight,
      physicalState: ingredient.pubchemData.physicalState,
      solubility: ingredient.pubchemData.solubility
    };
  }

  return { status, data: result };
};

/**
 * Get detailed information about an ingredient
 * @param {string} ingredientName - Name of ingredient
 * @returns {Promise<Object>} Detailed ingredient info
 */
const getIngredientDetails = async (ingredientName) => {
  try {
    // Find ingredient
    const ingredient = await Ingredient.findOne({
      $or: [
        { inciName: { $regex: new RegExp(`^${ingredientName}$`, 'i') } },
        { commonName: { $regex: new RegExp(`^${ingredientName}$`, 'i') } }
      ]
    }).populate('pubmedBenefits');

    if (!ingredient) {
      return null;
    }

    // Get PubMed benefits summary
    const benefitsSummary = await PubMedBenefit.getBenefitsSummary(ingredientName);

    // Get ECHA safety check
    const safetyCheck = await ECHASafety.checkSafety(ingredientName);

    return {
      basicInfo: {
        inciName: ingredient.inciName,
        commonName: ingredient.commonName,
        category: ingredient.category,
        description: ingredient.description,
        chemicalFormula: ingredient.chemicalFormula,
        casNumber: ingredient.casNumber
      },
      classification: {
        isNatural: ingredient.isNatural,
        isVegan: ingredient.isVegan,
        crueltyFree: ingredient.crueltyFree
      },
      safety: {
        rating: ingredient.safetyRating,
        notes: ingredient.safetyNotes,
        isGenerallySafe: ingredient.isGenerallySafe,
        echaData: ingredient.echaData,
        echaCheck: safetyCheck
      },
      benefits: {
        benefits: ingredient.benefits,
        conditions: ingredient.conditions,
        pubmedSummary: benefitsSummary
      },
      usage: {
        usage: ingredient.usage,
        typicalConcentration: ingredient.typicalConcentration
      },
      references: ingredient.externalLinks
    };

  } catch (error) {
    console.error('❌ Error in getIngredientDetails:', error.message);
    throw error;
  }
};

/**
 * Search ingredients by name or benefit
 * @param {string} query - Search query
 * @param {Object} options - Search options
 * @returns {Promise<Array>} Search results
 */
const searchIngredients = async (query, options = {}) => {
  try {
    const searchRegex = new RegExp(query, 'i');
    
    const results = await Ingredient.find({
      $or: [
        { inciName: searchRegex },
        { commonName: searchRegex },
        { benefits: searchRegex },
        { description: searchRegex }
      ]
    })
    .select('inciName commonName category safetyRating benefits conditions isNatural')
    .sort({ safetyRating: -1 })
    .limit(options.limit || 20);

    return results.map(r => ({
      id: r._id,
      inciName: r.inciName,
      commonName: r.commonName,
      category: r.category,
      safetyRating: r.safetyRating,
      benefits: r.benefits,
      isNatural: r.isNatural
    }));

  } catch (error) {
    console.error('❌ Error in searchIngredients:', error.message);
    throw error;
  }
};

// Export all functions
module.exports = {
  getRecommendations,
  filterBySafety,
  getIngredientDetails,
  searchIngredients
};

