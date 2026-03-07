# Skin Analysis Backend API

This project includes a Node.js/Express backend, a Python AI service, and MongoDB.
It supports skin condition analysis via image uploads, recommendations, and safety filtering.

External Data Sources:
- **PubMed** is a biomedical literature database maintained by the National Centre for Biotechnology Information under the National Institutes of Health. It provides access to peer-reviewed research articles in toxicology, dermatology, pharmacology, and life sciences.
- **PubChem** is a public chemical database developed by the National Institutes of Health. It provides detailed chemical and molecular information about compounds.
- **ECHA** is the European Union’s regulatory body responsible for chemical safety under REACH regulation. It provides official hazard classification of chemicals.

The backend can query these services to enrich analysis results and stay up to date with live datasets.

## Model Training & Data Updates

A basic training script (`ai-service/train_model.py`) is provided; you should supply a labeled image dataset and run this periodically or on new data. The AI service loads the model from `model/skin_model.h5` at startup and can be extended to reload updated weights via an endpoint.

External data sources (PubMed, PubChem, ECHA) can also be polled or queried live through `backend/services/ExternalDataService.js`. These APIs allow the application to fetch up–to–date literature, chemical details, and official hazard classifications.

## Product Compatibility Analysis

A new endpoint `/api/analyze-product` accepts an ingredient list (and optional skin condition) and returns a compatibility summary along with fetched PubChem/ECHA data. Likewise, the AI service exposes `/predict-with-product` which combines image classification with a product ingredient list, suitable for front‑end integration.



A Node.js/Express backend API for analyzing skin conditions and recommending safe cosmetic products. Integrates with a Python TensorFlow AI service for image analysis and MongoDB for ingredient data.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [API Endpoints](#api-endpoints)
- [Testing](#testing)
- [Docker Setup](#docker-setup)
- [Android Integration](#android-integration)

## ✨ Features

- **Skin Image Analysis**: Upload skin photos for AI-powered condition detection
- **Ingredient Recommendations**: Get personalized product recommendations based on skin condition
- **Safety Filtering**: Cross-reference ingredients against ECHA hazard classifications
- **Scientific Data**: Integration with PubMed research, PubChem chemical data, and ECHA safety information
- **CORS Enabled**: Ready for ngrok tunnel integration with Android app

## 🛠 Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **File Upload**: Multer
- **HTTP Client**: Axios
- **Validation**: express-validator

### AI Service
- **Framework**: FastAPI (Python)
- **ML**: TensorFlow 2.15
- **Image Processing**: Pillow, NumPy

### Database
- **MongoDB**: For storing ingredient, safety, and research data

## 📁 Project Structure

```
d:/
├── .env.example              # Environment variables template
├── package.json              # Node.js dependencies
├── server.js                 # Application entry point
├── docker-compose.yml        # MongoDB container setup
├── README.md                 # This file
│
├── backend/                  # Express.js backend
│   ├── app.js               # Express app configuration
│   ├── config/
│   │   └── db.js            # MongoDB connection
│   ├── controllers/
│   │   └── SkinAnalysisController.js
│   ├── middleware/
│   │   └── errorHandler.js  # Error handling middleware
│   ├── models/
│   │   ├── Ingredient.js    # Ingredient schema
│   │   ├── ECHASafety.js    # Safety data schema
│   │   └── PubMedBenefit.js # Research data schema
│   ├── routes/
│   │   └── apiRoutes.js     # API route definitions
│   ├── services/
│   │   ├── PythonApiService.js
│   │   └── RecommendationService.js
│   └── utils/
│       └── logger.js        # Logging utility
│
└── ai-service/              # Python TensorFlow service
    ├── main.py             # FastAPI application
    ├── requirements.txt    # Python dependencies
    └── model/              # TensorFlow model files
        └── skin_model.h5
```

## 📌 Prerequisites

- Node.js 18 or higher
- Python 3.9-3.11
- MongoDB (local or Docker)
- npm or yarn

## 🔧 Installation

### 1. Clone the repository

```bash
cd d:/ghostlabs
```

### 2. Install Node.js dependencies

```bash
npm install
```

### 3. Install Python AI service dependencies

```bash
cd ai-service
pip install -r requirements.txt
cd ..
```

### 4. Set up environment variables

Copy `.env.example` to `.env` and configure:

```bash
copy .env.example .env
```

### 5. Start MongoDB

Using Docker:
```bash
docker-compose up -d
```

Or use a local MongoDB instance.

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/skin_analysis` |
| `PYTHON_API_URL` | Python AI service URL | `http://localhost:8000` |
| `AI_CONFIDENCE_THRESHOLD` | Minimum confidence for classification | `0.75` |
| `CORS_ORIGIN` | Allowed CORS origins | `*` |
| `MAX_FILE_SIZE` | Max upload file size (bytes) | `10485760` |

## 🚀 Running the Application

### Option 1: Start All Services

#### Step 1: Start MongoDB (Docker)
```bash
docker-compose up -d
```

#### Step 2: Start Python AI Service
```bash
cd ai-service
python main.py
```

The AI service will run on `http://localhost:8000`

#### Step 3: Start Node.js Backend
```bash
npm start
```

The backend will run on `http://localhost:3000`

### Option 2: Using ngrok for Android Testing

1. Start the backend server:
```bash
npm start
```

2. Expose via ngrok:
```bash
ngrok http 3000
```

3. Use the ngrok HTTPS URL in your Android app

## 📡 API Endpoints

### 1. Analyze Skin Image

```
POST /api/analyze-skin
Content-Type: multipart/form-data
```

**Request:**
```
Field: image (file)
```

**Response:**
```json
{
  "success": true,
  "data": {
    "condition": "Acne",
    "confidence": 0.88,
    "meetsThreshold": true,
    "threshold": 0.75,
    "message": "Successfully classified as Acne"
  }
}
```

### 2. Get Recommendations

```
GET /api/recommendations/:condition
```

**Parameters:**
- `condition`: Skin condition (e.g., "acne", "dry-skin")

**Query Options:**
- `limit`: Max results (default: 20)
- `category`: Filter by category

**Response:**
```json
{
  "success": true,
  "data": {
    "condition": "acne",
    "count": 15,
    "recommendations": [...]
  }
}
```

### 3. Filter by Safety

```
POST /api/safety-filter
Content-Type: application/json
```

**Request:**
```json
{
  "ingredients": ["Salicylic Acid", "Benzoyl Peroxide", "Niacinamide"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "safe": [...],
    "unsafe": [...],
    "unknown": [...]
  },
  "summary": {
    "safeCount": 2,
    "unsafeCount": 1,
    "isAllSafe": false
  }
}
```

### 4. Search Ingredients

```
GET /api/search?q=hydration&limit=10
```

### 5. Get Ingredient Details

```
GET /api/ingredient/niacinamide
```

### 6. Health Check

```
GET /api/health
```

## 🧪 Testing

### Run Tests
```bash
npm test
```

### Manual API Testing

Using curl:

```bash
# Analyze skin image
curl -X POST http://localhost:3000/api/analyze-skin \
  -F "image=@skin-photo.jpg"

# Get recommendations
curl http://localhost:3000/api/recommendations/acne

# Filter by safety
curl -X POST http://localhost:3000/api/safety-filter \
  -H "Content-Type: application/json" \
  -d '{"ingredients": ["Niacinamide", "Retinol"]}'
```

## 🐳 Docker Setup

### Start MongoDB Only

```bash
docker-compose up -d
```

### Stop MongoDB

```bash
docker-compose down
```

### View Logs

```bash
docker-compose logs -f mongodb
```

## 📱 Android Integration

### Using ngrok

1. Start the backend:
```bash
npm start
```

2. Start ngrok:
```bash
ngrok http 3000
```

3. Use the ngrok HTTPS URL in your Android app:
```
https://[your-ngrok-id].ngrok.io/api/analyze-skin
```

### Android HTTP Client Example

```java
// OkHttp example
OkHttpClient client = new OkHttpClient();

RequestBody requestBody = new MultipartBody.Builder()
    .setType(MultipartBody.FORM)
    .addFormDataPart("image", "skin.jpg",
        RequestBody.create(MediaType.parse("image/jpeg"), imageFile))
    .build();

Request request = new Request.Builder()
    .url("https://your-ngrok-url.ngrok.io/api/analyze-skin")
    .post(requestBody)
    .build();

Response response = client.newCall(request).execute();
```

## 📄 License

MIT License

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

