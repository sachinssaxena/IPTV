$ErrorActionPreference = "Continue"

# Configure Node & npm into environment PATH
$nodeDir = "C:\Users\sachi\AppData\Roaming\fnm\node-versions\v26.13.0\installation"
$npmDir = "C:\Users\sachi\AppData\Roaming\npm"

if (Test-Path $nodeDir) {
    $env:PATH = "$nodeDir;$npmDir;" + $env:PATH
}

Set-Location "C:\Users\sachi\Downloads\iptv"

Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "       IPTV Web Application - Dev Server        " -ForegroundColor Yellow
Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "Node: $(node -v)" -ForegroundColor Green
Write-Host "npm:  $(npm -v)" -ForegroundColor Green
Write-Host ""
Write-Host "Starting Expo Web on http://localhost:8081 ..." -ForegroundColor Yellow
Write-Host "Press 'w' in this terminal to re-open web browser." -ForegroundColor DarkGray
Write-Host ""

& npm.cmd run web
