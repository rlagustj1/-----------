# ================================================================
#  Let's Encrypt SSL Certificate Auto-Initialization Script
#  For: originex.phyedu.net (PowerShell Version)
#
#  Solves the chicken-and-egg problem:
#  1. Creates a temporary self-signed certificate
#  2. Starts Nginx with it
#  3. Requests real certificates from Let's Encrypt
#  4. Reloads Nginx with the real certificates
# ================================================================

$ErrorActionPreference = "Stop"

# --- Configuration ---
$DOMAIN = if ($env:DOMAIN) { $env:DOMAIN } else { "originex.phyedu.net" }
$EMAIL = if ($env:CERT_EMAIL) { $env:CERT_EMAIL } else { "your_email@example.com" }
$STAGING = if ($env:STAGING) { $env:STAGING } else { "0" }
$RSA_KEY_SIZE = 4096
$DATA_PATH = "./certbot"

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  [SSL] Let's Encrypt Certificate Initialization" -ForegroundColor Cyan
Write-Host "  Domain: $DOMAIN" -ForegroundColor Green
Write-Host "  Email:  $EMAIL" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# --- Check if certificate already exists ---
if (Test-Path "$DATA_PATH/conf/live/$DOMAIN") {
    Write-Host "[!] Existing certificate found for $DOMAIN" -ForegroundColor Yellow
    $decision = Read-Host "    Do you want to replace it? (y/N)"
    if ($decision -ne "y" -and $decision -ne "Y") {
        Write-Host "[OK] Keeping existing certificate. Exiting." -ForegroundColor Green
        exit 0
    }
}

# --- Download recommended TLS parameters ---
Write-Host "[*] Downloading recommended TLS parameters..." -ForegroundColor Cyan
if (-not (Test-Path "$DATA_PATH/conf/options-ssl-nginx.conf") -or -not (Test-Path "$DATA_PATH/conf/ssl-dhparams.pem")) {
    New-Item -ItemType Directory -Path "$DATA_PATH/conf" -Force | Out-Null
    Invoke-WebRequest -Uri "https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf" -OutFile "$DATA_PATH/conf/options-ssl-nginx.conf"
    Invoke-WebRequest -Uri "https://raw.githubusercontent.com/certbot/certbot/master/certbot/certbot/ssl-dhparams.pem" -OutFile "$DATA_PATH/conf/ssl-dhparams.pem"
    Write-Host "[OK] TLS parameters downloaded" -ForegroundColor Green
} else {
    Write-Host "[OK] TLS parameters already exist" -ForegroundColor Green
}

# --- Create dummy certificate ---
Write-Host "[*] Creating temporary self-signed certificate..." -ForegroundColor Cyan
$CERT_PATH = "$DATA_PATH/conf/live/$DOMAIN"
New-Item -ItemType Directory -Path $CERT_PATH -Force | Out-Null

docker compose run --rm --entrypoint "openssl req -x509 -nodes -newkey rsa:$RSA_KEY_SIZE -days 1 -keyout /etc/letsencrypt/live/$DOMAIN/privkey.pem -out /etc/letsencrypt/live/$DOMAIN/fullchain.pem -subj /CN=localhost" certbot
if ($LASTEXITCODE -ne 0) { throw "Failed to create temporary certificate" }
Write-Host "[OK] Temporary certificate created" -ForegroundColor Green

# --- Start Nginx ---
Write-Host "[*] Starting Nginx with temporary certificate..." -ForegroundColor Cyan
docker compose up --force-recreate -d nginx
if ($LASTEXITCODE -ne 0) { throw "Failed to start Nginx" }
Write-Host "[OK] Nginx started" -ForegroundColor Green

# Wait for Nginx to be ready
Write-Host "[*] Waiting for Nginx to be ready..." -ForegroundColor Cyan
Start-Sleep -Seconds 5

# --- Delete dummy certificate ---
Write-Host "[*] Removing temporary certificate..." -ForegroundColor Cyan
docker compose run --rm --entrypoint "rm -Rf /etc/letsencrypt/live/$DOMAIN && rm -Rf /etc/letsencrypt/archive/$DOMAIN && rm -Rf /etc/letsencrypt/renewal/$DOMAIN.conf" certbot
if ($LASTEXITCODE -ne 0) { throw "Failed to remove temporary certificate" }
Write-Host "[OK] Temporary certificate removed" -ForegroundColor Green

# --- Request real certificate ---
Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  Requesting Let's Encrypt certificate..." -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan

$STAGING_ARG = ""
if ($STAGING -ne "0") {
    $STAGING_ARG = "--staging"
    Write-Host "[!] Using STAGING environment (for testing)" -ForegroundColor Yellow
} else {
    Write-Host "[OK] Using PRODUCTION environment" -ForegroundColor Green
}

docker compose run --rm --entrypoint "certbot certonly --webroot -w /var/www/certbot $STAGING_ARG --email $EMAIL --domain $DOMAIN --rsa-key-size $RSA_KEY_SIZE --agree-tos --no-eff-email --force-renewal" certbot
if ($LASTEXITCODE -ne 0) { throw "Failed to obtain certificate" }

Write-Host ""
Write-Host "[OK] Certificate obtained successfully!" -ForegroundColor Green

# --- Reload Nginx ---
Write-Host "[*] Reloading Nginx with new certificate..." -ForegroundColor Cyan
docker compose exec nginx nginx -s reload
if ($LASTEXITCODE -ne 0) { throw "Failed to reload Nginx" }
Write-Host "[OK] Nginx reloaded" -ForegroundColor Green

# --- Done ---
Write-Host ""
Write-Host "================================================================" -ForegroundColor Green
Write-Host "  [DONE] SSL Certificate Setup Complete!" -ForegroundColor Green
Write-Host "  URL: https://$DOMAIN" -ForegroundColor Green
Write-Host "  Auto-renewal is enabled (every 12 hours check)" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""
