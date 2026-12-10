# Builds the Chrome Web Store upload: dist\TabTailor-<version>.zip
# Run from anywhere:  pwsh -File store\build-zip.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content (Join-Path $root 'manifest.json') -Raw | ConvertFrom-Json).version

# Only what the extension needs at runtime; store/, docs/, .git stay out.
$include = 'manifest.json', 'background.js', 'popup.html', 'popup.js', 'assets'

$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$zip = Join-Path $dist "TabTailor-$version.zip"

Push-Location $root
try {
  Compress-Archive -Path $include -DestinationPath $zip -Force
} finally {
  Pop-Location
}
Write-Host "Built $zip"
