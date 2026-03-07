"""
Skin Analysis AI Service
========================================
FastAPI service that accepts skin images, processes them
through TensorFlow, and returns skin condition predictions.

Features:
- Accepts multipart image uploads
- Preprocesses images (224x224, normalized)
- Runs TensorFlow model prediction
- Applies 75% confidence threshold
- Returns condition and confidence score
"""

import os
import io
import logging
from datetime import datetime
from typing import List, Optional, Dict, Any

# FastAPI imports
from fastapi import FastAPI, File, UploadFile, HTTPException, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

# Image processing
from PIL import Image
import numpy as np

# TensorFlow imports
import tensorflow as tf
from tensorflow.keras.preprocessing import image as keras_image
from tensorflow.keras.applications.efficientnet import preprocess_input

# Environment variables
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# ===========================================
# CONFIGURATION
# ===========================================

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Configuration from environment
CONF_THRESHOLD = float(os.getenv('AI_CONFIDENCE_THRESHOLD', '0.75'))
MODEL_PATH = os.getenv('MODEL_PATH', 'model/skin_model.h5')
IMG_SIZE = int(os.getenv('IMG_SIZE', '224'))
MODEL_INPUT_SIZE = (IMG_SIZE, IMG_SIZE)

# ===========================================
# FASTAPI APP
# ===========================================

app = FastAPI(
    title="Skin Analysis AI Service",
    description="TensorFlow-based skin condition prediction API",
    version="1.0.0"
)

# CORS middleware - allow all origins for ngrok
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ===========================================
# MODEL LOADING
# ===========================================

# Global model variable
model = None
class_labels = [
    "Acne",
    "Aging",
    "Dark Spots",
    "Dry Skin",
    "Eczema",
    "Normal Skin",
    "Oily Skin",
    "Psoriasis",
    "Rosacea",
    "Sensitive Skin"
]


def load_model():
    """
    Load the TensorFlow model on startup.
    Falls back to a simple classifier if model file not found.
    """
    global model
    
    try:
        # Try to load custom model
        if os.path.exists(MODEL_PATH):
            logger.info(f"Loading model from: {MODEL_PATH}")
            model = tf.keras.models.load_model(MODEL_PATH)
            logger.info("✅ Custom model loaded successfully")
        else:
            # Create a simple demo model for testing
            logger.warning(f"Model not found at {MODEL_PATH}, using demo model")
            model = create_demo_model()
            logger.info("✅ Demo model created successfully")
            
    except Exception as e:
        logger.error(f"Error loading model: {e}")
        # Create a simple fallback model
        model = create_demo_model()
        logger.info("✅ Fallback model created")


def create_demo_model():
    """
    Create a simple demo model for testing purposes.
    In production, replace with actual trained model.
    """
    # Simple sequential model for demo
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(IMG_SIZE, IMG_SIZE, 3)),
        tf.keras.layers.Conv2D(32, (3, 3), activation='relu'),
        tf.keras.layers.MaxPooling2D((2, 2)),
        tf.keras.layers.Conv2D(64, (3, 3), activation='relu'),
        tf.keras.layers.MaxPooling2D((2, 2)),
        tf.keras.layers.Conv2D(64, (3, 3), activation='relu'),
        tf.keras.layers.Flatten(),
        tf.keras.layers.Dense(64, activation='relu'),
        tf.keras.layers.Dropout(0.5),
        tf.keras.layers.Dense(len(class_labels), activation='softmax')
    ])
    
    # Compile the model
    model.compile(
        optimizer='adam',
        loss='categorical_crossentropy',
        metrics=['accuracy']
    )
    
    return model


def preprocess_image(image_bytes: bytes) -> np.ndarray:
    """
    Preprocess image for model prediction.
    
    Steps:
    1. Load image from bytes
    2. Resize to 224x224
    3. Convert to RGB (handle grayscale)
    4. Convert to array
    5. Normalize pixel values
    6. Add batch dimension
    
    Args:
        image_bytes: Raw image bytes
        
    Returns:
        Preprocessed image array
    """
    try:
        # Load image from bytes
        img = Image.open(io.BytesIO(image_bytes))
        
        # Convert to RGB if needed
        if img.mode != 'RGB':
            img = img.convert('RGB')
        
        # Resize to model input size
        img = img.resize(MODEL_INPUT_SIZE, Image.Resampling.LANCZOS)
        
        # Convert to numpy array
        img_array = np.array(img, dtype=np.float32)
        
        # Preprocess for EfficientNet (or your model)
        # This normalizes the image using ImageNet mean/std
        img_array = preprocess_input(img_array)
        
        # Add batch dimension: (1, 224, 224, 3)
        img_array = np.expand_dims(img_array, axis=0)
        
        logger.debug(f"Image preprocessed: shape={img_array.shape}")
        
        return img_array
        
    except Exception as e:
        logger.error(f"Error preprocessing image: {e}")
        raise ValueError(f"Failed to preprocess image: {str(e)}")


def predict_condition(image_bytes: bytes) -> Dict[str, Any]:
    """
    Run prediction on preprocessed image.
    
    Args:
        image_bytes: Raw image bytes
        
    Returns:
        Dictionary with prediction results
    """
    global model
    
    # Preprocess the image
    preprocessed_img = preprocess_image(image_bytes)
    
    # Run prediction
    predictions = model.predict(preprocessed_img, verbose=0)
    
    # Get the top prediction
    # predictions shape: (1, num_classes)
    prediction_probs = predictions[0]
    
    # Get index of highest probability
    top_index = np.argmax(prediction_probs)
    top_confidence = float(prediction_probs[top_index])
    
    # Get the predicted class
    predicted_condition = class_labels[top_index]
    
    # Get top 3 predictions for more info
    top_3_indices = np.argsort(prediction_probs)[::-1][:3]
    top_3_predictions = [
        {
            "condition": class_labels[i],
            "confidence": float(prediction_probs[i])
        }
        for i in top_3_indices
    ]
    
    # Apply confidence threshold
    meets_threshold = top_confidence >= CONF_THRESHOLD
    
    # If below threshold, classify as Unclassified
    if not meets_threshold:
        predicted_condition = "Unclassified"
    
    result = {
        "condition": predicted_condition,
        "confidence": round(top_confidence, 4),
        "meets_threshold": meets_threshold,
        "threshold": CONF_THRESHOLD,
        "all_predictions": top_3_predictions,
        "model_info": {
            "input_size": MODEL_INPUT_SIZE,
            "num_classes": len(class_labels),
            "class_labels": class_labels
        }
    }
    
    logger.info(f"Prediction: {predicted_condition} ({top_confidence:.2%}), meets threshold: {meets_threshold}")
    
    return result


# ===========================================
# STARTUP EVENT
# ===========================================

@app.on_event("startup")
async def startup_event():
    """Load model on startup"""
    logger.info("🚀 Starting Skin Analysis AI Service...")
    load_model()
    logger.info("✅ Service ready")


# ===========================================
# ROUTES
# ===========================================

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "Skin Analysis AI Service",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "predict": "POST /predict",
            "health": "GET /health",
            "info": "GET /"
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "model_loaded": model is not None,
        "confidence_threshold": CONF_THRESHOLD
    }


@app.get("/conditions")
async def get_conditions():
    """Get list of supported skin conditions"""
    return {
        "conditions": class_labels,
        "count": len(class_labels),
        "confidence_threshold": CONF_THRESHOLD
    }


@app.post("/predict")
async def predict(
    file: UploadFile = File(..., description="Skin image file")
) -> Dict[str, Any]:
    """
    Analyze skin image and predict condition.
    
    Accepts:
        - Multipart form data with 'file' field
        - Supported formats: JPEG, PNG, WebP
        
    Returns:
        JSON with condition and confidence score
        
    Example Response:
        {
            "condition": "Acne",
            "confidence": 0.88,
            "meets_threshold": true,
            "threshold": 0.75,
            "all_predictions": [
                {"condition": "Acne", "confidence": 0.88},
                {"condition": "Oily Skin", "confidence": 0.07},
                {"condition": "Normal Skin", "confidence": 0.03}
            ]
        }
    """
    # Validate file type
    allowed_types = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    content_type = file.content_type
    
    if content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type. Allowed: {', '.join(allowed_types)}"
        )
    
    # Validate file size (max 10MB)
    MAX_SIZE = 10 * 1024 * 1024  # 10MB
    
    try:
        # Read file contents
        contents = await file.read()
        
        # Check file size
        if len(contents) > MAX_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File too large. Maximum size: {MAX_SIZE / 1024 / 1024}MB"
            )
        
        logger.info(f"Processing image: {file.filename}, size: {len(contents)} bytes")
        
        # Run prediction
        result = predict_condition(contents);
        
        # Add metadata
        result["filename"] = file.filename
        result["content_type"] = content_type
        result["timestamp"] = datetime.utcnow().isoformat()
        
        return result
        
    except HTTPException:
        # Re-raise HTTP exceptions
        raise
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Prediction failed: {str(e)}"
        )


# combined endpoint: analyze skin + product
@app.post("/predict-with-product")
async def predict_with_product(
    file: UploadFile = File(..., description="Skin image file"),
    ingredients: Optional[List[str]] = None
) -> Dict[str, Any]:
    """Analyze skin and return prediction along with provided product ingredients.
    This stub simply forwards to the basic predict and attaches the ingredient list.
    """
    result = await predict(file)
    if ingredients:
        result["ingredients"] = ingredients
    return result


@app.post("/predict-base64")
async def predict_base64(data: dict):
    """
    Alternative endpoint that accepts base64-encoded images.
    
    Request body:
        {
            "image": "base64_encoded_string"
        }
    """
    try:
        # Get base64 string
        b64_image = data.get("image")
        
        if not b64_image:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing 'image' field in request body"
            )
        
        # Decode base64
        import base64
        image_bytes = base64.b64decode(b64_image)
        
        # Run prediction
        result = predict_condition(image_bytes)
        
        return result
        
    except base64.binascii.Error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid base64 encoding"
        )
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Prediction failed: {str(e)}"
        )


# ===========================================
# RUN SERVER
# ===========================================

if __name__ == "__main__":
    import uvicorn
    
    # Get port from environment or use default
    PORT = int(os.getenv("PORT", "8000"))
    
    # Run server
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=PORT,
        reload=os.getenv("DEBUG", "false").lower() == "true"
    )

