/**
 * Ingredient Model (Mongoose Schema)
 * ========================================
 * Represents cosmetic ingredients with INCI names, 
 * category information, and references to safety/benefit data.
 * 
 * Data Sources:
 * - INCI: International Nomenclature of Cosmetic Ingredients
 * - PubMed: Scientific research on benefits
 * - PubChem: Chemical data
 * - ECHA: Safety and toxicity classifications
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

// Define the Ingredient schema
const ingredientSchema = new Schema(
  {
    // INCI (International Nomenclature of Cosmetic Ingredients) standardized name
    // This is the official name required on product labels
    inciName: {
      type: String,
      required: [true, 'INCI name is required'],
      trim: true,
      uppercase: true,
      index: true
    },
    
    // Common/brand name for the ingredient
    commonName: {
      type: String,
      trim: true,
      lowercase: true
    },
    
    // Chemical formula (from PubChem)
    chemicalFormula: {
      type: String,
      trim: true
    },
    
    // CAS Registry Number (Chemical Abstracts Service)
    // Unique identifier for chemicals
    casNumber: {
      type: String,
      trim: true,
      match: [/^\d{2,7}-\d{2}-\d$/, 'Please provide a valid CAS number']
    },
    
    // Category of the ingredient (e.g., moisturizer, cleanser, sunscreen)
    category: {
      type: String,
      enum: [
        'moisturizer',
        'cleanser',
        'exfoliant',
        'sunscreen',
        'antioxidant',
        'anti-inflammatory',
        'brightening',
        'acne-treatment',
        'anti-aging',
        'serum',
        'toner',
        'mask',
        'oil',
        'butter',
        'extract',
        'preservative',
        'fragrance',
        'emollient',
        'humectant',
        'emulsifier',
        'other'
      ],
      index: true
    },
    
    // Skin conditions this ingredient helps with
    // Links to conditions like "acne", "dry-skin", "aging", etc.
    conditions: [{
      type: String,
      trim: true,
      lowercase: true,
      index: true
    }],
    
    // Brief description of the ingredient
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    
    // Main benefits of the ingredient
    benefits: [{
      type: String,
      trim: true
    }],
    
    // Usage instructions or recommended concentration
    usage: {
      type: String,
      maxlength: [200, 'Usage instructions cannot exceed 200 characters']
    },
    
    // Typical concentration in cosmetic products (percentage)
    typicalConcentration: {
      type: String,
      trim: true
    },
    
    // Whether this ingredient is considered natural/organic
    isNatural: {
      type: Boolean,
      default: false
    },
    
    // Vegan status
    isVegan: {
      type: Boolean,
      default: true
    },
    
    // Animal testing status
    crueltyFree: {
      type: Boolean,
      default: true
    },
    
    // Array of PubMed benefit study references
    // References to PubMedBenefit documents
    pubmedBenefits: [{
      type: Schema.Types.ObjectId,
      ref: 'PubMedBenefit'
    }],
    
    // PubChem chemical data
    // Embedded object for quick access
    pubchemData: {
      // Molecular weight
      molecularWeight: Number,
      // Physical state at room temperature
      physicalState: String,
      // Solubility
      solubility: String,
      // pH range
      phRange: String,
      // Color
      color: String,
      // Additional PubChem CID
      pubchemCid: Number
    },
    
    // ECHA safety classifications
    // Embedded object for hazard information
    echaData: {
      // ECHA substance ID
      substanceId: String,
      // Classification (e.g., "Skin Irrit. 2", "Eye Dam. 1")
      classifications: [String],
      // Hazard statements (e.g., "H315", "H318")
      hazardStatements: [String],
      // Precautionary statements
      precautionaryStatements: [String],
      // Signal word: "Danger", "Warning", or "None"
      signalWord: {
        type: String,
        enum: ['Danger', 'Warning', 'None', ''],
        default: 'None'
      },
      // Safety data sheet URL
      sdsUrl: String,
      // Last updated date from ECHA
      lastUpdated: Date
    },
    
    // Safety rating (1-5, 5 being safest)
    safetyRating: {
      type: Number,
      min: [1, 'Safety rating must be at least 1'],
      max: [5, 'Safety rating cannot exceed 5'],
      default: 3
    },
    
    // Overall safety assessment
    safetyNotes: {
      type: String,
      maxlength: [300, 'Safety notes cannot exceed 300 characters']
    },
    
    // External links for more information
    externalLinks: {
      ewg: String,        // Environmental Working Group
      cosmeticsInfo: String,
      PaulaChoice: String,
      incidecoder: String
    },
    
    // Image URL for the ingredient
    imageUrl: {
      type: String
    },
    
    // Verification status
    isVerified: {
      type: Boolean,
      default: false
    },
    
    // Source of the data (for tracking)
    dataSource: {
      type: String,
      enum: ['inci', 'pubmed', 'pubchem', 'echa', 'manual', 'other'],
      default: 'manual'
    }
  },
  {
    // Enable automatic timestamps
    timestamps: true,
    
    // Configure toJSON transformation
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// ====================
// VIRTUAL PROPERTIES
// ====================

// Virtual for full name display
ingredientSchema.virtual('displayName').get(function() {
  return this.inciName + (this.commonName ? ` (${this.commonName})` : '');
});

// Virtual to check if ingredient is generally safe
ingredientSchema.virtual('isGenerallySafe').get(function() {
  return this.safetyRating >= 3 && 
         !this.echaData?.classifications?.some(c => c.includes('Cat. 1') || c.includes('Cat. 2'));
});

// ====================
// INDEXES
// ====================

// Compound index for searching by condition and category
ingredientSchema.index({ conditions: 1, category: 1 });

// Compound index for safety filtering
ingredientSchema.index({ safetyRating: 1, 'echaData.classifications': 1 });

// Text index for full-text search
ingredientSchema.index({ inciName: 'text', commonName: 'text', description: 'text' });

// ====================
// STATIC METHODS
// ====================

/**
 * Find ingredients by skin condition
 * @param {string} condition - Skin condition to search for
 * @returns {Promise<Ingredient[]>} Array of matching ingredients
 */
ingredientSchema.statics.findByCondition = function(condition) {
  return this.find({ 
    conditions: condition.toLowerCase() 
  }).populate('pubmedBenefits');
};

/**
 * Find safe ingredients, excluding hazardous ones
 * @param {Array} excludeHazards - Array of hazard classifications to exclude
 * @returns {Promise<Ingredient[]>} Array of safe ingredients
 */
ingredientSchema.statics.findSafe = function(excludeHazards = []) {
  const query = { safetyRating: { $gte: 3 } };
  
  if (excludeHazards.length > 0) {
    query['echaData.classifications'] = { $nin: excludeHazards };
  }
  
  return this.find(query);
};

/**
 * Find ingredients by category
 * @param {string} category - Category to search for
 * @returns {Promise<Ingredient[]>} Array of matching ingredients
 */
ingredientSchema.statics.findByCategory = function(category) {
  return this.find({ category: category.toLowerCase() });
};

/**
 * Search ingredients by name
 * @param {string} searchTerm - Search term
 * @returns {Promise<Ingredient[]>} Array of matching ingredients
 */
ingredientSchema.statics.searchByName = function(searchTerm) {
  return this.find({
    $or: [
      { inciName: { $regex: searchTerm, $options: 'i' } },
      { commonName: { $regex: searchTerm, $options: 'i' } }
    ]
  });
};

// ====================
// INSTANCE METHODS
// ====================

/**
 * Check if ingredient is safe for a specific condition
 * @param {string} condition - Skin condition to check
 * @returns {Object} Safety assessment
 */
ingredientSchema.methods.checkSafetyFor = function(condition) {
  const isHelpful = this.conditions.includes(condition.toLowerCase());
  const isSafe = this.safetyRating >= 3;
  const hasHazard = this.echaData?.classifications?.some(
    c => c.includes('Cat. 1') || c.includes('Cat. 2')
  );
  
  return {
    recommended: isHelpful && isSafe && !hasHazard,
    isHelpful,
    isSafe,
    hasHazard,
    safetyRating: this.safetyRating
  };
};

/**
 * Get summary of the ingredient
 * @returns {Object} Summary object
 */
ingredientSchema.methods.getSummary = function() {
  return {
    id: this._id,
    inciName: this.inciName,
    commonName: this.commonName,
    category: this.category,
    conditions: this.conditions,
    safetyRating: this.safetyRating,
    isNatural: this.isNatural
  };
};

// ====================
// MIDDLEWARE (HOOKS)
// ====================

// Pre-save middleware to normalize data
ingredientSchema.pre('save', function(next) {
  // Normalize INCI name to uppercase
  if (this.inciName) {
    this.inciName = this.inciName.toUpperCase().trim();
  }
  
  // Normalize conditions to lowercase
  if (this.conditions && this.conditions.length > 0) {
    this.conditions = this.conditions.map(c => c.toLowerCase().trim());
  }
  
  // Normalize category
  if (this.category) {
    this.category = this.category.toLowerCase();
  }
  
  next();
});

// Create the Ingredient model
const Ingredient = mongoose.model('Ingredient', ingredientSchema);

module.exports = Ingredient;

