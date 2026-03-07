/**
 * PubMed Benefit Model (Mongoose Schema)
 * ========================================
 * Stores scientific research data from PubMed about 
 * cosmetic ingredient benefits and efficacy.
 * 
 * PubMed (National Library of Medicine) provides:
 * - Peer-reviewed research articles
 * - Clinical trial data
 * - Scientific abstracts
 * - Meta-analyses
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

// Define the PubMed Benefit schema
const pubMedBenefitSchema = new Schema(
  {
    // Reference to the ingredient
    ingredientId: {
      type: Schema.Types.ObjectId,
      ref: 'Ingredient'
    },
    
    // Ingredient name studied
    ingredientName: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
      index: true
    },
    
    // PubMed ID (PMID) - unique identifier
    pubmedId: {
      type: String,
      required: [true, 'PubMed ID is required'],
      unique: true,
      trim: true,
      index: true
    },
    
    // PubMed URL (for reference)
    pubmedUrl: {
      type: String
    },
    
    // Article title
    title: {
      type: String,
      required: [true, 'Article title is required']
    },
    
    // Article authors
    authors: [{
      type: String
    }],
    
    // Journal name
    journal: {
      type: String,
      required: true
    },
    
    // Publication date
    publicationDate: {
      type: Date
    },
    
    // Publication year (for easier filtering)
    publicationYear: {
      type: Number
    },
    
    // DOI (Digital Object Identifier)
    doi: {
      type: String,
      trim: true
    },
    
    // Article abstract
    abstract: {
      type: String
    },
    
    // Study type
    studyType: {
      type: String,
      enum: [
        'randomized-controlled-trial',
        'clinical-trial',
        'cohort-study',
        'case-control',
        'cross-sectional',
        'in-vitro',
        'animal-study',
        'review',
        'meta-analysis',
        'systematic-review',
        'other'
      ],
      index: true
    },
    // Whether this is a clinical trial
    isClinicalTrial: {
      type: Boolean,
      default: false
    },
    
    // Number of participants (for clinical studies)
    participants: {
      type: Number
    },
    
    // Study duration (in days)
    duration: {
      type: Number
    },
    
    // Specific benefits found in the study
    benefits: [{
      type: String,
      trim: true
    }],
    
    // Skin conditions studied
    conditions: [{
      type: String,
      lowercase: true,
      trim: true,
      index: true
    }],
    
    // Efficacy rating (1-5)
    efficacyRating: {
      type: Number,
      min: 1,
      max: 5
    },
    
    // Study conclusions
    conclusions: {
      type: String
    },
    
    // Side effects observed
    sideEffects: [{
      type: String
    }],
    
    // Statistical significance
    statisticalSignificance: {
      // p-value if reported
      pValue: String,
      // Whether results were statistically significant
      isSignificant: Boolean
    },
    
    // Dosage/concentration used in study
    dosage: {
      type: String
    },
    
    // Formulation used
    formulation: {
      type: String
    },
    
    // Comparison group (if any)
    comparison: {
      ingredient: String,
      result: String
    },
    
    // Key findings (bullet points)
    keyFindings: [{
      type: String
    }],
    
    // Limitations noted
    limitations: [{
      type: String
    }],
    
    // Funding source
    fundingSource: {
      type: String
    },
    
    // Conflicts of interest
    conflictsOfInterest: {
      type: String
    },
    
    // Data quality assessment
    dataQuality: {
      // Quality score (0-10)
      qualityScore: {
        type: Number,
        min: 0,
        max: 10
      },
      // Reliability rating
      reliability: {
        type: String,
        enum: ['high', 'medium', 'low', 'unreliable'],
        default: 'medium'
      },
      // Assessment notes
      notes: String
    },
    
    // Relevance to cosmetic use
    cosmeticRelevance: {
      type: String,
      enum: ['highly-relevant', 'relevant', 'somewhat-relevant', 'not-relevant'],
      default: 'relevant'
    },
    
    // Last updated
    lastUpdated: {
      type: Date,
      default: Date.now
    },
    
    // Verification status
    isVerified: {
      type: Boolean,
      default: false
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

// Virtual for formatted citation
pubMedBenefitSchema.virtual('citation').get(function() {
  const authors = this.authors?.slice(0, 3).join(', ');
  const etAl = this.authors?.length > 3 ? ' et al.' : '';
  return `${authors}${etAl} (${this.publicationYear}). ${this.title}. ${this.journal}.`;
});

// Virtual to check if recent (within 5 years)
pubMedBenefitSchema.virtual('isRecent').get(function() {
  const fiveYearsAgo = new Date();
  fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
  return this.publicationDate >= fiveYearsAgo;
});

// Virtual for evidence strength
pubMedBenefitSchema.virtual('evidenceStrength').get(function() {
  const strongTypes = ['randomized-controlled-trial', 'meta-analysis', 'systematic-review'];
  const mediumTypes = ['clinical-trial', 'cohort-study'];
  
  if (strongTypes.includes(this.studyType)) return 'strong';
  if (mediumTypes.includes(this.studyType)) return 'moderate';
  return 'limited';
});

// ====================
// INDEXES
// ====================

// Compound index for searching by ingredient and condition
pubMedBenefitSchema.index({ ingredientName: 1, conditions: 1 });

// Compound index for filtering by study type and date
pubMedBenefitSchema.index({ studyType: 1, publicationYear: -1 });

// Index for clinical trials only
pubMedBenefitSchema.index({ isClinicalTrial: 1, efficacyRating: -1 });

// Text index for full-text search
pubMedBenefitSchema.index({ title: 'text', abstract: 'text', ingredientName: 'text' });

// ====================
// STATIC METHODS
// ====================

/**
 * Find by PubMed ID
 * @param {string} pubmedId - PubMed ID to search
 * @returns {Promise<PubMedBenefit>} PubMed benefit data
 */
pubMedBenefitSchema.statics.findByPubmedId = function(pubmedId) {
  return this.findOne({ pubmedId: pubmedId.trim() });
};

/**
 * Find by ingredient name
 * @param {string} name - Ingredient name
 * @returns {Promise<PubMedBenefit[]>} Array of benefit studies
 */
pubMedBenefitSchema.statics.findByIngredient = function(name) {
  return this.find({ 
    ingredientName: { $regex: new RegExp(name, 'i') } 
  }).sort({ publicationYear: -1 });
};

/**
 * Find by skin condition
 * @param {string} condition - Skin condition
 * @returns {Promise<PubMedBenefit[]>} Array of benefit studies
 */
pubMedBenefitSchema.statics.findByCondition = function(condition) {
  return this.find({ 
    conditions: condition.toLowerCase() 
  }).sort({ publicationYear: -1 });
};

/**
 * Find clinical trials only
 * @param {string} condition - Optional condition filter
 * @returns {Promise<PubMedBenefit[]>} Clinical trials
 */
pubMedBenefitSchema.statics.findClinicalTrials = function(condition = null) {
  const query = { isClinicalTrial: true };
  if (condition) {
    query.conditions = condition.toLowerCase();
  }
  return this.find(query).sort({ efficacyRating: -1 });
};

/**
 * Find high-quality studies
 * @param { - Optional ingredient filter
 * @returnsstring} ingredient {Promise<PubMedBenefit[]>} High quality studies
 */
pubMedBenefitSchema.statics.findHighQuality = function(ingredient = null) {
  const query = { 
    'dataQuality.reliability': { $in: ['high', 'medium'] }
  };
  if (ingredient) {
    query.ingredientName = { $regex: new RegExp(ingredient, 'i') };
  }
  return this.find(query).sort({ 'dataQuality.qualityScore': -1 });
};

/**
 * Get benefits summary for an ingredient
 * @param {string} name - Ingredient name
 * @returns {Promise<Object>} Summary object
 */
pubMedBenefitSchema.statics.getBenefitsSummary = async function(name) {
  const studies = await this.find({ 
    ingredientName: { $regex: new RegExp(name, 'i') } 
  });
  
  if (studies.length === 0) {
    return {
      found: false,
      count: 0
    };
  }
  
  const clinicalTrials = studies.filter(s => s.isClinicalTrial);
  const recentStudies = studies.filter(s => s.isRecent);
  const avgEfficacy = studies.reduce((acc, s) => acc + (s.efficacyRating || 0), 0) / studies.length;
  
  // Aggregate all benefits
  const allBenefits = studies.flatMap(s => s.benefits || []);
  const uniqueBenefits = [...new Set(allBenefits)];
  
  // Aggregate all conditions
  const allConditions = studies.flatMap(s => s.conditions || []);
  const uniqueConditions = [...new Set(allConditions)];
  
  return {
    found: true,
    count: studies.length,
    clinicalTrialsCount: clinicalTrials.length,
    recentStudiesCount: recentStudies.length,
    averageEfficacy: Math.round(avgEfficacy * 10) / 10,
    benefits: uniqueBenefits,
    conditions: uniqueConditions,
    evidenceStrength: studies[0]?.evidenceStrength || 'unknown'
  };
};

// ====================
// INSTANCE METHODS
// ====================

/**
 * Check if study supports a specific benefit claim
 * @param {string} benefit - Benefit to check
 * @returns {boolean} True if supports
 */
pubMedBenefitSchema.methods.supportsBenefit = function(benefit) {
  return this.benefits?.some(b => 
    b.toLowerCase().includes(benefit.toLowerCase())
  );
};

/**
 * Get study summary
 * @returns {Object} Summary object
 */
pubMedBenefitSchema.methods.getSummary = function() {
  return {
    pubmedId: this.pubmedId,
    title: this.title,
    ingredientName: this.ingredientName,
    studyType: this.studyType,
    isClinicalTrial: this.isClinicalTrial,
    publicationYear: this.publicationYear,
    efficacyRating: this.efficacyRating,
    conditions: this.conditions,
    keyFindings: this.keyFindings,
    evidenceStrength: this.evidenceStrength
  };
};

// ====================
// MIDDLEWARE (HOOKS)
// ====================

// Pre-save middleware
pubMedBenefitSchema.pre('save', function(next) {
  // Extract publication year from date
  if (this.publicationDate && !this.publicationYear) {
    this.publicationYear = this.publicationDate.getFullYear();
  }
  
  // Normalize ingredient name
  if (this.ingredientName) {
    this.ingredientName = this.ingredientName.trim();
  }
  
  // Normalize conditions to lowercase
  if (this.conditions && this.conditions.length > 0) {
    this.conditions = this.conditions.map(c => c.toLowerCase().trim());
  }
  
  // Set PubMed URL if not provided
  if (this.pubmedId && !this.pubmedUrl) {
    this.pubmedUrl = `https://pubmed.ncbi.nlm.nih.gov/${this.pubmedId}/`;
  }
  
  // Update timestamp
  this.lastUpdated = new Date();
  
  next();
});

// Create the PubMedBenefit model
const PubMedBenefit = mongoose.model('PubMedBenefit', pubMedBenefitSchema);

module.exports = PubMedBenefit;

