# Simple test to get the actual API response
$uri = "http://localhost:3000/api/analyze-skin"

# Create the multipart form data
$filePathToUpload = "test_image.jpg"

# Create boundary
$boundary = [System.Guid]::NewGuid().ToString()

# Read the file
$fileBytes = [System.IO.File]::ReadAllBytes($filePathToUpload)
$fileStream = [System.IO.MemoryStream]::new($fileBytes)

# Create body
$bodyLines = @(
    "--$boundary"
    "Content-Disposition: form-data; name=`"image`"; filename=`"test_image.jpg`""
    "Content-Type: image/jpeg"
    ""
    [System.Text.Encoding]::GetEncoding("iso-8859-1").GetString($fileBytes)
    "--$boundary--"
)

$body = -join ($bodyLines | ForEach-Object { $_ + "`r`n" })

Write-Host "Making request to: $uri" -ForegroundColor Yellow
Write-Host ""

try {
    $result = Invoke-WebRequest -Uri $uri -Method POST -ContentType "multipart/form-data; boundary=$boundary" -Body $body
    
    Write-Host "Status Code: $($result.StatusCode)" -ForegroundColor Green
    Write-Host ""
    Write-Host "Response:" -ForegroundColor Cyan
    $json = $result.Content | ConvertFrom-Json
    $json | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}
