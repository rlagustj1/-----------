# ================================================================
#  Cloudflare Origin Certificate Installer
#  For: originex.phyedu.net (PowerShell)
#
#  Usage:
#  1. Go to Cloudflare Dashboard > SSL/TLS > Origin Server
#  2. Click "Create Certificate"
#  3. Copy the Origin Certificate and Private Key
#  4. Run this script and paste when prompted
# ================================================================

$ErrorActionPreference = "Stop"

$DOMAIN = if ($env:DOMAIN) { $env:DOMAIN } else { "originex.phyedu.net" }
$CERT_DIR = "./certbot/conf/live/$DOMAIN"

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  Cloudflare Origin Certificate Installer" -ForegroundColor Cyan
Write-Host "  Domain: $DOMAIN" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# --- Create directory ---
New-Item -ItemType Directory -Path $CERT_DIR -Force | Out-Null

# --- Certificate ---
Write-Host "[1/2] Paste the Origin Certificate (PEM)." -ForegroundColor Yellow
Write-Host "       Paste everything including -----BEGIN/END CERTIFICATE-----" -ForegroundColor Yellow
Write-Host "       After pasting, type 'END' on a new line and press Enter." -ForegroundColor Yellow
Write-Host ""

$certLines = @()
while ($true) {
    $line = Read-Host
    if ($line -eq "END") { break }
    $certLines += $line
}
$certContent = $certLines -join "`n"
$certContent | Out-File -FilePath "$CERT_DIR/fullchain.pem" -Encoding ASCII -NoNewline
Write-Host "[OK] Certificate saved." -ForegroundColor Green
Write-Host ""

# --- Private Key ---
Write-Host "[2/2] Paste the Private Key (PEM)." -ForegroundColor Yellow
Write-Host "       Paste everything including -----BEGIN/END PRIVATE KEY-----" -ForegroundColor Yellow
Write-Host "       After pasting, type 'END' on a new line and press Enter." -ForegroundColor Yellow
Write-Host ""

$keyLines = @()
while ($true) {
    $line = Read-Host
    if ($line -eq "END") { break }
    $keyLines += $line
}
$keyContent = $keyLines -join "`n"
$keyContent | Out-File -FilePath "$CERT_DIR/privkey.pem" -Encoding ASCII -NoNewline
Write-Host "[OK] Private key saved." -ForegroundColor Green

# --- Restart Nginx ---
Write-Host ""
Write-Host "[*] Restarting Nginx..." -ForegroundColor Cyan
docker compose restart nginx
if ($LASTEXITCODE -ne 0) { throw "Failed to restart Nginx" }
Write-Host "[OK] Nginx restarted" -ForegroundColor Green

# --- Done ---
Write-Host ""
Write-Host "================================================================" -ForegroundColor Green
Write-Host "  [DONE] SSL Certificate Installed!" -ForegroundColor Green
Write-Host "  URL: https://$DOMAIN" -ForegroundColor Green
Write-Host "" -ForegroundColor Green
Write-Host "  Cloudflare Settings:" -ForegroundColor Green
Write-Host "    - SSL/TLS mode: Full (Strict)" -ForegroundColor Green
Write-Host "    - Proxy status: Proxied (orange cloud)" -ForegroundColor Green
Write-Host "    - Origin port:  3143" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""
