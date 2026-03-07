# Test script for Skin Analysis API

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Testing Skin Analysis API Endpoints" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health Check
Write-Host "Test 1: Health Check" -ForegroundColor Yellow
$health = Invoke-WebRequest -Uri "http://localhost:3000/api/health" -Method GET
Write-Host $health.Content | ConvertFrom-Json | ConvertTo-Json
Write-Host ""

# Test 2: Recommendations
Write-Host "Test 2: Get Recommendations for Acne" -ForegroundColor Yellow
$recs = Invoke-WebRequest -Uri "http://localhost:3000/api/recommendations/acne" -Method GET
Write-Host $recs.Content | ConvertFrom-Json | ConvertTo-Json
Write-Host ""

# Test 3: Safety Filter
Write-Host "Test 3: Safety Filter" -ForegroundColor Yellow
$body = @{
    ingredients = @("salicylic acid", "niacinamide", "benzoyl peroxide")
} | ConvertTo-Json

$safe = Invoke-WebRequest -Uri "http://localhost:3000/api/safety-filter" -Method POST -ContentType "application/json" -Body $body
Write-Host $safe.Content | ConvertFrom-Json | ConvertTo-Json
Write-Host ""

Write-Host "========================================" -ForegroundColor Green
Write-Host "All tests completed!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

