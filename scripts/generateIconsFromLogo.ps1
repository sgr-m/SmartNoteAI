Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\sagar\.gemini\antigravity-ide\brain\7d74a841-d22a-4764-90b6-a448fbde06fd\.user_uploaded\media_1792945471736.png"
$destAssets = "c:\Users\sagar\OneDrive\Documents\Antigravity_SmartBoard App\smartboard-studio\assets"
$destIcons = "c:\Users\sagar\OneDrive\Documents\Antigravity_SmartBoard App\smartboard-studio\assets\icons"
$destPublic = "c:\Users\sagar\OneDrive\Documents\Antigravity_SmartBoard App\smartboard-studio\public\assets\icons"

New-Item -ItemType Directory -Force -Path $destAssets | Out-Null
New-Item -ItemType Directory -Force -Path $destIcons | Out-Null
New-Item -ItemType Directory -Force -Path $destPublic | Out-Null

# Copy original logo as logo.png
Copy-Item -Force $srcPath (Join-Path $destAssets "logo.png")
Copy-Item -Force $srcPath (Join-Path $destIcons "logo.png")
Copy-Item -Force $srcPath (Join-Path $destPublic "logo.png")

$src = [System.Drawing.Bitmap]::FromFile($srcPath)
Write-Output "Source Dimensions: $($src.Width) x $($src.Height)"

# Generate transparent icons using Python pipeline
$pythonScript = Join-Path $PSScriptRoot "generateTransparentIcons.py"
if (Test-Path $pythonScript) {
    Write-Output "Generating transparent application icons via Python..."
    python $pythonScript
} else {
    Write-Error "Could not find $pythonScript"
}
