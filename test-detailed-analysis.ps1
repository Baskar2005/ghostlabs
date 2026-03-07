# Test Enhanced Skin Analysis Response

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Testing Detailed Skin Analysis Response" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Check if test image exists
$testImagePath = "test_image.jpg"
if (!(Test-Path $testImagePath)) {
    Write-Host "Creating test image..." -ForegroundColor Yellow
    # Create a simple test image (1x1 pixel)
    $bitmap = New-Object System.Drawing.Bitmap(100, 100)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.FillRectangle([System.Drawing.Brushes]::LightBlue, 0, 0, 100, 100)
    $bitmap.Save($testImagePath, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    Write-Host "Created test image: $testImagePath" -ForegroundColor Green
}

Write-Host "Testing API endpoint: http://localhost:3000/api/analyze-skin" -ForegroundColor Yellow

try {
    # Create multipart form data
    $boundary = "----WebKitFormBoundary" + [guid]::NewGuid().ToString("N")

    # Read image file
    $imageBytes = [System.IO.File]::ReadAllBytes($testImagePath)
    $imageContent = [System.Text.Encoding]::GetEncoding("iso-8859-1").GetString($imageBytes)

    # Build multipart body
    $bodyLines = @(
        "--$boundary",
        "Content-Disposition: form-data; name=`"image`"; filename=`"test_image.jpg`"",
        "Content-Type: image/jpeg",
        "",
        $imageContent,
        "--$boundary--"
    )

    $body = $bodyLines -join "`r`n"

    # Make request
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/analyze-skin" -Method POST -ContentType "multipart/form-data; boundary=$boundary" -Body $body -TimeoutSec 30

    Write-Host "✅ Response received!" -ForegroundColor Green
    Write-Host ""

    # Parse and display response
    $jsonResponse = $response.Content | ConvertFrom-Json

    Write-Host "=== BASIC INFO ===" -ForegroundColor Yellow
    Write-Host "Condition: $($jsonResponse.data.condition)"
    Write-Host "Confidence: $($jsonResponse.data.confidence)%"
    Write-Host "Severity: $($jsonResponse.data.analysis.severity)"
    Write-Host ""

    Write-Host "=== DETAILED ANALYSIS ===" -ForegroundColor Yellow
    Write-Host "Description: $($jsonResponse.data.analysis.description)"
    Write-Host ""
    Write-Host "Causes:" -ForegroundColor Cyan
    $jsonResponse.data.analysis.causes | ForEach-Object { Write-Host "  • $_" }
    Write-Host ""
    Write-Host "Recommendations:" -ForegroundColor Cyan
    $jsonResponse.data.analysis.recommendations | ForEach-Object { Write-Host "  • $_" }
    Write-Host ""

    Write-Host "=== RECOMMENDATIONS ===" -ForegroundColor Yellow
    Write-Host "$($jsonResponse.data.recommendations.summary)"
    if ($jsonResponse.data.recommendations.ingredients.Count -gt 0) {
        Write-Host "Sample ingredients:"
        $jsonResponse.data.recommendations.ingredients | Select-Object -First 3 | ForEach-Object {
            Write-Host "  • $($_.inciName) - $($_.description)"
        }
    }
    Write-Host ""

    Write-Host "=== EXTERNAL DATA ===" -ForegroundColor Yellow
    Write-Host "$($jsonResponse.external.researchSummary)"
    if ($jsonResponse.external.pubmed.Count -gt 0) {
        Write-Host "Recent articles:"
        $jsonResponse.external.pubmed | Select-Object -First 2 | ForEach-Object {
            Write-Host "  • $($_.title)"
        }
    }

} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "Test completed!" -ForegroundColor Green