# Comprehensive API Integration Testing Script
# Tests backend connectivity to Python AI service

Write-Host "================================" -ForegroundColor Cyan
Write-Host "Skin Analysis API Integration Test" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check container status
Write-Host "1. Checking Container Status..." -ForegroundColor Yellow
docker ps --filter "name=skin_analysis" --format "table {{.Names}}\t{{.Status}}"
Write-Host ""

# Check backend logs for errors
Write-Host "2. Checking Backend Logs (last 30 lines)..." -ForegroundColor Yellow
docker logs skin_analysis_backend --tail 30 2>&1 | Select-Object -Last 10
Write-Host ""

# Check AI service logs
Write-Host "3. Checking AI Service Logs (last 20 lines)..." -ForegroundColor Yellow
docker logs skin_analysis_ai --tail 20 | Select-Object -Last 5
Write-Host ""

# Test backend health
Write-Host "4. Testing Backend Health Endpoint..." -ForegroundColor Yellow
try {
    $health = Invoke-WebRequest -Uri "http://localhost:3000/api/health" -TimeoutSec 5 -UseBasicParsing
    Write-Host "✅ Backend Health:" -ForegroundColor Green
    $health.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
} catch {
    Write-Host "❌ Backend Health Check Failed:" $_.Exception.Message -ForegroundColor Red
}
Write-Host ""

# Test AI service health (local)
Write-Host "5. Testing AI Service Health (Local)..." -ForegroundColor Yellow
try {
    $aiHealth = Invoke-WebRequest -Uri "http://localhost:8000/health" -TimeoutSec 5 -UseBasicParsing
    Write-Host "✅ AI Service Health:" -ForegroundColor Green
    $aiHealth.Content | Write-Host
} catch {
    Write-Host "❌ AI Service Health Check Failed:" $_.Exception.Message -ForegroundColor Red
}
Write-Host ""

# Test network connectivity from backend to AI service
Write-Host "6. Testing Backend->AI Service Connectivity (Docker Network)..." -ForegroundColor Yellow
$testCmd = 'curl -s http://skin_analysis_ai:8000/health || echo "Connection failed"'
docker exec skin_analysis_backend sh -c $testCmd 2>&1
Write-Host ""

# Create test image
Write-Host "7. Creating Test Image..." -ForegroundColor Yellow
$testImagePath = "test_image.jpg"
if (-not (Test-Path $testImagePath)) {
    # Create a simple 224x224 test image
    Add-Type -AssemblyName System.Drawing
    $bitmap = New-Object System.Drawing.Bitmap(224, 224)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.Clear([System.Drawing.Color]::White)
    $graphics.Dispose()
    $bitmap.Save($testImagePath, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    $bitmap.Dispose()
    Write-Host "✅ Test image created: $testImagePath"
} else {
    Write-Host "✅ Test image found: $testImagePath"
}
Write-Host ""

# Test analyze-skin endpoint
Write-Host "8. Testing /api/analyze-skin Endpoint..." -ForegroundColor Yellow
try {
    $form = @{
        image = Get-Item -Path $testImagePath
    }
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/analyze-skin" `
        -Method Post `
        -Form $form `
        -TimeoutSec 30 `
        -UseBasicParsing
    
    Write-Host "✅ Analyze-Skin Response:" -ForegroundColor Green
    $response.Content | ConvertFrom-Json | ConvertTo-Json | Write-Host
} catch {
    Write-Host "❌ Analyze-Skin Failed:" $_.Exception.Message -ForegroundColor Red
    if ($_.Exception.Response) {
        Write-Host "Response Status:" $_.Exception.Response.StatusCode
    }
}
Write-Host ""

Write-Host "================================" -ForegroundColor Cyan
Write-Host "Testing Complete!" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
