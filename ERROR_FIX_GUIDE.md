# Android App 500 Error - Troubleshooting Guide

## Issue Summary
The Android app successfully connects to the backend API through the ngrok tunnel and uploads an image to `/api/analyze-skin`, but receives a **500 Internal Server Error** after ~2.8 seconds.

## Root Cause Analysis
The 500 error happens when the backend tries to forward the uploaded image to the Python AI service for analysis. The most likely cause is:

**Incorrect network hostname**: The backend was trying to reach `http://ai-service:8000` but should use the Docker container name `http://skin_analysis_ai:8000`.

## Solution Applied
Updated `.env` file to use the correct container name:
```env
PYTHON_API_URL=http://skin_analysis_ai:8000
```

## Steps to Apply the Fix

### 1. Verify .env Configuration
Check that `.env` contains:
```
PYTHON_API_URL=http://skin_analysis_ai:8000
```

### 2. Restart Backend Container
```powershell
docker-compose restart backend
```

### 3. Wait for Backend to Be Healthy
```powershell
docker ps --filter "name=backend"
# Wait for status to show "Up ... (healthy)"
```

### 4. Test the Fix
Run the comprehensive test script:
```powershell
. .\test-integration.ps1
```

This will:
- Check all container statuses
- Verify backend and AI service are responding
- Test Docker network connectivity
- Create a test image
- Attempt to analyze the test image through the full pipeline

## Expected Results After Fix

### Successful Response
The `/api/analyze-skin` endpoint should return:
```json
{
  "success": true,
  "data": {
    "condition": "Acne",
    "confidence": 0.85,
    "meetsThreshold": true,
    "threshold": 0.75,
    "message": "Successfully classified as Acne"
  },
  "meta": {
    "fileName": "image.jpg",
    "fileSize": 1856129,
    "processingTime": 2800
  }
}
```

## Docker Network Explanation

In docker-compose, services communicate using their service names:
- Service name `mongodb` → container name `skin_analysis_mongo`
- Service name `ai-service` → container name `skin_analysis_ai`
- Service name `backend` → container name `skin_analysis_backend`

**Important**: For DNS resolution in Docker networks, use the **container_name**, not the service name.

## If Issue Persists

### Check Backend Logs
```powershell
docker logs skin_analysis_backend --tail 50
```

Look for errors like:
- `ECONNREFUSED` - Python service not running
- `Network error` - Hostname not resolving
- `request timed out` - Service taking too long to respond

### Check AI Service Logs
```powershell
docker logs skin_analysis_ai --tail 50
```

Look for TensorFlow loading errors or model initialization issues.

### Test Docker Network Directly
```powershell
docker exec skin_analysis_backend curl http://skin_analysis_ai:8000/health
```

This tests if the backend container can reach the AI service.

### Verify Container Networking
```powershell
docker network inspect skin_analysis_network
```

Ensure all three containers (backend, ai-service, mongodb) are connected.

## Current Status

✅ **Fixes Applied**:
- Updated `.env` with correct Python service hostname
- Backend API is running and accepting uploads
- All services (API, AI, Database) responding to health checks
- ngrok tunnel is active and public

⏳ **Pending**:
1. Restart backend container with new `.env` values
2. Test full integration with sample image
3. Retry Android app upload to verify fix

## Next Steps for User

1. Open a fresh terminal with Docker available
2. Navigate to d:\ghostlabs
3. Run: `docker-compose restart backend`
4. Wait 5-10 seconds for container to restart
5. Run: `.\test-integration.ps1` to verify the fix
6. Test the Android app again with an image
7. Check logs if issues persist

## Notes

- The ngrok tunnel URL is: `https://pockily-dissilient-jutta.ngrok-free.dev`
- Android app should POST to: `https://pockily-dissilient-jutta.ngrok-free.dev/api/analyze-skin` with multipart form-data containing 'image' field
- All services are running in Docker containers and must communicate using container names
