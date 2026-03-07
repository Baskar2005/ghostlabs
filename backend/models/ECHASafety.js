/**
 * ECHA Safety Model (Mongoose Schema)
 * ========================================
 * Stores safety and toxicity data from ECHA (European Chemicals Agency).
 * Used to cross-reference cosmetic ingredients against hazard classifications.
 * 
 * ECHA (European Chemicals Agency) provides:
 * - CLP hazard classifications
 * - Safety data sheets
 * - REACH registration data
 * - Hazard statements (H-codes)
 * - Precautionary statements (P-codes)
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

// Define the ECHA Safety schema
const echaSafetySchema = new Schema(
  {
    // Reference to the ingredient (optional, can be used for population)
    ingredientId: {
      type: Schema.Types.ObjectId,
      ref: 'Ingredient'
    },
    
    // Ingredient name (common or INCI)
    ingredientName: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
      index: true
    },
    
    // CAS Registry Number
    casNumber: {
      type: String,
      required: [true, 'CAS number is required'],
      unique: true,
      trim: true,
      index: true
    },
    
    // EC (EINECS) Number
    ecNumber: {
      type: String,
      trim: true
    },
    
    // ECHA Substance ID
    substanceId: {
      type: String,
      trim: true,
      index: true
    },
    
    // CLP Classification (Classification, Labelling and Packaging)
    // Examples: "Skin Irrit. 2", "Eye Dam. 1", "Skin Sens. 1"
    classifications: [{
      hazardClass: String,       // e.g., "Skin Irritation"
      hazardCategory: String,    // e.g., "Category 2"
      hazardCode: String,        // e.g., "H315"
      signalWord: String          // "Danger" or "Warning"
    }],
    
    // Hazard statements (H-codes)
    // Each code has a description
    hazardStatements: [{
      // H-code (e.g., "H315")
      code: {
        type: String,
        required: true
      },
      // Full description (e.g., "Causes skin irritation")
      description: {
        type: String
      },
      // Severity level (1-3, 3 being most severe)
      severity: {
        type: Number,
        min: 1,
        max: 3,
        default: 1
      }
    }],
    
    // Precautionary statements (P-codes)
    // Safety measures to take when handling the substance
    precautionaryStatements: [{
      // P-code (e.g., "P280")
      code: {
        type: String,
        required: true
      },
      // Full description
      description: {
        type: String
      }
    }],
    
    // Signal word required on label
    signalWord: {
      type: String,
      enum: ['Danger', 'Warning', 'None'],
      default: 'None'
    },
    
    // pictograms - hazard symbols (URLs or identifiers)
    pictograms: [{
      type: String
    }],
    
    // Toxicological information
    toxicology: {
      // Acute toxicity data
      acuteToxicity: {
        oral: String,
        dermal: String,
        inhalation: String
      },
      // Skin corrosion/irritation
      skinIrritation: String,
      // Serious eye damage/irritation
      eyeIrritation: String,
      // Respiratory sensitization
      respiratorySensitization: String,
      // Skin sensitization
      skinSensitization: String,
      // Germ cell mutagenicity
      germCellMutagenicity: String,
      // Carcinogenicity
      carcinogenicity: String,
      // Reproductive toxicity
      reproductiveToxicity: String,
      // Specific target organ toxicity (single exposure)
      stotSE: String,
      // Specific target organ toxicity (repeated exposure)
      stotRE: String,
      // Aspiration hazard
      aspirationHazard: String
    },
    
    // Exposure limits (if available)
    exposureLimits: {
      // Workplace exposure limit
      wel: String,
      // Biological limit value
      blv: String
    },
    
    // First aid measures
    firstAidMeasures: {
      ifInhaled: String,
      ifOnSkin: String,
      ifInEyes: String,
      ifSwallowed: String
    },
    
    // Fire fighting measures
    fireFighting: {
      suitableExtinguishingMedia: String,
      unsuitableExtinguishingMedia: String,
      specialHazards: String,
      protectiveEquipment: String
    },
    
    // Personal protection equipment recommendations
    ppeRecommendations: [String],
    
    // Handling and storage
    handlingStorage: {
      safeHandling: String,
      storageConditions: String
    },
    
    // Disposal information
    disposal: {
      wasteTreatment: String,
      packagingDisposal: String
    },
    
    // Transport information
    transportClassification: {
      unNumber: String,
      unProperShippingName: String,
      transportHazardClass: String,
      packingGroup: String
    },
    
    // Regulatory information
    regulatoryInfo: {
      // REACH status
      reachStatus: {
        type: String,
        enum: ['registered', 'preregistered', 'exempt', 'not-required', 'unknown'],
        default: 'unknown'
      },
      // Restrictions
      restrictions: [String],
      // Other regulations
      otherRegulations: [String]
    },
    
    // Safety Data Sheet URL
    sdsUrl: {
      type: String
    },
    
    // ECHA page URL
    echaUrl: {
      type: String
    },
    
    // Data quality assessment
    dataQuality: {
      source: {
        type: String,
        enum: ['echa', 'manufacturer', 'literature', 'calculated', 'unknown'],
        default: 'unknown'
      },
      reliability: {
        type: String,
        enum: ['high', 'medium', 'low', 'unreliable'],
        default: 'medium'
      },
      lastValidated: Date
    },
    
    // Last update from ECHA
    lastUpdated: {
      type: Date,
      default: Date.now
    },
    
    // Notes
    notes: {
      type: String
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

// Virtual to check if substance has severe hazards
echaSafetySchema.virtual('hasSevereHazards').get(function() {
  return this.hazardStatements.some(h => 
    h.severity === 3 || 
    h.code.startsWith('H3')
  );
});

// Virtual to check if substance is banned/restricted
echaSafetySchema.virtual('isRestricted').get(function() {
  return this.regulatoryInfo?.restrictions?.length > 0;
});

// Virtual to get overall hazard level
echaSafetySchema.virtual('hazardLevel').get(function() {
  if (this.signalWord === 'Danger') return 3;
  if (this.signalWord === 'Warning') return 2;
  return 1;
});

// ====================
// INDEXES
// ====================

// Compound index for searching
echaSafetySchema.index({ ingredientName: 1, casNumber: 1 });

// Index for hazard filtering
echaSafetySchema.index({ 'hazardStatements.severity': 1 });

// Text index for searching
echaSafetySchema.index({ ingredientName: 'text', substanceId: 'text' });

// ====================
// STATIC METHODS
// ====================

/**
 * Find by CAS number
 * @param {string} casNumber - CAS number to search
 * @returns {Promise<ECHASafety>} ECHA safety data
 */
echaSafetySchema.statics.findByCasNumber = function(casNumber) {
  return this.findOne({ casNumber: casNumber.trim() });
};

/**
 * Find by ingredient name
 * @param {string} name - Ingredient name
 * @returns {Promise<ECHASafety>} ECHA safety data
 */
echaSafetySchema.statics.findByIngredientName = function(name) {
  return this.findOne({ 
    ingredientName: { $regex: new RegExp(name, 'i') } 
  });
};

/**
 * Find all hazardous substances (for filtering)
 * @param {number} minSeverity - Minimum severity level
 * @returns {Promise<ECHASafety[]>} Hazardous substances
 */
echaSafetySchema.statics.findHazardous = function(minSeverity = 1) {
  return this.find({
    'hazardStatements.severity': { $gte: minSeverity }
  });
};

/**
 * Find safe substances (no severe hazards)
 * @returns {Promise<ECHASafety[]>} Safe substances
 */
echaSafetySchema.statics.findSafe = function() {
  return this.find({
    $or: [
      { signalWord: 'None' },
      { signalWord: { $exists: false } },
      { signalWord: '' }
    ],
    'hazardStatements.severity': { $lt: 3 }
  });
};

/**
 * Check if an ingredient is safe
 * @param {string} name - Ingredient name
 * @returns {Promise<Object>} Safety assessment
 */
echaSafetySchema.statics.checkSafety = async function(name) {
  const data = await this.findOne({ 
    ingredientName: { $regex: new RegExp(`^${name}$`, 'i') } 
  });
  
  if (!data) {
    return {
      found: false,
      isSafe: null,
      message: 'No safety data available'
    };
  }
  
  const isSafe = data.signalWord !== 'Danger' && 
                 !data.hazardStatements.some(h => h.severity >= 3);
  
  return {
    found: true,
    isSafe,
    signalWord: data.signalWord,
    hazardLevel: data.hazardLevel,
    hazardStatements: data.hazardStatements,
    hasSevereHazards: data.hasSevereHazards,
    classifications: data.classifications
  };
};

// ====================
// INSTANCE METHODS
// ====================

/**
 * Check if this substance has a specific hazard
 * @param {string} hazardCode - Hazard code (e.g., "H315")
 * @returns {boolean} True if has the hazard
 */
echaSafetySchema.methods.hasHazard = function(hazardCode) {
  return this.hazardStatements.some(h => h.code === hazardCode);
};

/**
 * Get safety summary
 * @returns {Object} Summary object
 */
echaSafetySchema.methods.getSummary = function() {
  return {
    ingredientName: this.ingredientName,
    casNumber: this.casNumber,
    signalWord: this.signalWord,
    hazardLevel: this.hazardLevel,
    hasSevereHazards: this.hasSevereHazards,
    isRestricted: this.isRestricted,
    lastUpdated: this.lastUpdated
  };
};

// ====================
// MIDDLEWARE (HOOKS)
// ====================

// Pre-save middleware
echaSafetySchema.pre('save', function(next) {
  // Update timestamp
  this.lastUpdated = new Date();
  
  // Normalize ingredient name
  if (this.ingredientName) {
    this.ingredientName = this.ingredientName.trim();
  }
  
  // Normalize CAS number
  if (this.casNumber) {
    this.casNumber = this.casNumber.trim();
  }
  
  next();
});

// Create the ECHASafety model
const ECHASafety = mongoose.model('ECHASafety', echaSafetySchema);

module.exports = ECHASafety;

