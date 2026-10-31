<#
.SYNOPSIS
  One-click bas-relief pipeline for any portrait image.
.EXAMPLE
  .\scripts\build_artist_relief.ps1 -Artist "eason" -Image "public/images/eason-portrait.jpg"
#>
param(
  [Parameter(Mandatory)][string]$Artist,
  [Parameter(Mandatory)][string]$Image,
  [string]$ScratchDir = "scripts/.cache/$Artist",
  [string]$OutDir = "public/relief/$Artist",
  [double]$WAi = 0.5,
  [double]$WAlg = 0.6
)
$ErrorActionPreference = 'Stop'

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " [NOCTURNE] Offline Bas-Relief Pipeline: $Artist" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

# Step 1: Infer Matting & Normals via HuggingFace Spaces
$mattingDir = Join-Path $ScratchDir "matting"
$normalsDir = Join-Path $ScratchDir "normals"

if (-not (Test-Path "$mattingDir/*.npy")) {
  Write-Host "[1/3] Calling Sapiens2 Matting Space..." -ForegroundColor Green
  & "$PSScriptRoot/fetch_models.ps1" -Space "facebook-sapiens2-matting" -Image $Image -OutDir $mattingDir
} else {
  Write-Host "[1/3] Using cached Matting alpha." -ForegroundColor Gray
}

if (-not (Test-Path "$normalsDir/*.npy")) {
  Write-Host "[2/3] Calling Marigold Normals Space..." -ForegroundColor Green
  & "$PSScriptRoot/fetch_models.ps1" -Space "gonzalomartingarcia-marigold-e2e-ft-normals" -Endpoint "run_demo" -Image $Image -OutDir $normalsDir -ExtraJson ',0'
} else {
  Write-Host "[2/3] Using cached Marigold normals." -ForegroundColor Gray
}

# Step 3: Run local Poisson Baker (0 dependencies, pure numpy/PIL)
Write-Host "[3/3] Running Poisson Baker & Gradient-domain Blending..." -ForegroundColor Green
python "$PSScriptRoot/bake_artist.py" $Artist $Image $ScratchDir $OutDir --w_ai $WAi --w_alg $WAlg

Write-Host "[+] Complete! Baked assets saved to: $OutDir" -ForegroundColor Cyan
