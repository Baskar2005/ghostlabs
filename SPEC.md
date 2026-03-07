# Skin Analysis Backend API - Specification

## Project Overview
- **Project Name**: Skin Analysis Backend API
- **Type**: Node.js Microservice with Python AI Service
- **Core Functionality**: Analyzes skin photos from Android app, recommends safe cosmetic products based on scientific data
- **Target Users**: Android mobile application users

## Tech Stack
- **Backend**: Node.js + Express.js
- **Database**: MongoDB (via Mongoose)
- **AI Service**: Python + TensorFlow + FastAPI
- **Image Processing**: Multer (Node.js), TensorFlow (Python)

## Project Structure
```
d:/ghostlabs/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── SkinAnalysisController.js
│   ├── services/
│   │   ├── PythonApiService.js
│   │   └── RecommendationService.js
│   ├── models/
│   │   ├── Ingredient.js
│   │   ├── ECHASafety.js
│   │   └── PubMedBenefit.js
│   ├── routes/
│   │   └── apiRoutes.js
│   ├── middleware/
│   │   └── errorHandler.js
│   ├── app.js
│   ├── server.js
│   └── .env.example
├── ai-service/
│   ├── main.py
│   ├── model/
│   │   └── skin_model.h5 (placeholder)
│   └── requirements.txt
├── docker-compose.yml
├── package.json
└── README.md
```

## API Endpoints

### 1. POST /api/analyze-skin
- **Input**: Multipart form data with image file
- **Process**: 
  - Upload image using multer
  - Forward to Python TensorFlow service (http://localhost:8000/predict)
  - Return skin condition and confidence
- **Response**: `{ "condition": "string", "confidence": number }`

### 2. GET /api/recommendations/:condition
- **Input**: URL parameter - skin condition
- **Process**: Query MongoDB for ingredients matching the condition
- **Response**: Array of recommended ingredients with PubMed benefits

### 3. POST /api/safety-filter
- **Input**: JSON array of ingredient names
- **Process**: 
  - Query ECHA hazard classifications
  - Cross-reference with PubChem data
  - Filter out unsafe ingredients
- **Response**: Array of safe ingredients only

## Database Schemas

### Ingredient Model
- name (String, required)
- inciName (String) - standardized INCI name
- category (String) - e.g., "moisturizer", "cleanser"
- conditions (Array) - skin conditions it helps
- pubmedBenefits (Array of refs)
- pubchemData (Object) - chemical properties
- echaData (Object) - safety classifications
- createdAt, updatedAt (Dates)

### ECHASafety Model
- ingredientName (String)
- casNumber (String)
- hazardClassification (Array) - e.g., "H315", "H318"
- hazardStatements (Array)
- precautionaryStatements (Array)
- signalWord (String) - "Danger", "Warning", "None"
- lastUpdated (Date)

### PubMedBenefit Model
- ingredientName (String)
- pubmedId (String)
- title (String)
- abstract (String)
- benefits (Array)
- clinicalTrials (Boolean)
- publicationDate (Date)

## CORS Configuration
- Allow all origins (*) or dynamically accept ngrok headers
- Configure for ngrok forwarding URLs

## Acceptance Criteria
1. ✅ Server starts without errors
2. ✅ Image upload works via multer
3. ✅ Python service receives and processes images
4. ✅ Confidence threshold of 75% applied
5. ✅ MongoDB connection established
6. ✅ All three endpoints return correct responses
7. ✅ CORS properly configured for ngrok
8. ✅ Error handling on all endpoints
9. ✅ Docker Compose runs MongoDB

