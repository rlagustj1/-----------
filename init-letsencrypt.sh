#!/bin/bash

# ═══════════════════════════════════════════════════════════════
#  Let's Encrypt SSL Certificate Auto-Initialization Script
#  For: originex.phyedu.net
#
#  This script handles the chicken-and-egg problem:
#  Nginx needs SSL certs to start, but Certbot needs Nginx
#  running to verify the domain. We solve this by:
#  1. Creating a temporary self-signed certificate
#  2. Starting Nginx with it
#  3. Requesting real certificates from Let's Encrypt
#  4. Reloading Nginx with the real certificates
# ═══════════════════════════════════════════════════════════════

set -e

# ─── Configuration ───
DOMAIN="${DOMAIN:-originex.phyedu.net}"
EMAIL="${CERT_EMAIL:-your_email@example.com}"
STAGING="${STAGING:-0}"  # Set to 1 for testing (avoid rate limits)
RSA_KEY_SIZE=4096
DATA_PATH="./certbot"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  🔒 Let's Encrypt SSL Certificate Initialization${NC}"
echo -e "${CYAN}  📍 Domain: ${GREEN}${DOMAIN}${NC}"
echo -e "${CYAN}  📧 Email:  ${GREEN}${EMAIL}${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
echo ""

# ─── Check if certificate already exists ───
if [ -d "$DATA_PATH/conf/live/$DOMAIN" ]; then
    echo -e "${YELLOW}⚠  Existing certificate found for $DOMAIN${NC}"
    read -p "   Do you want to replace it? (y/N) " decision
    if [ "$decision" != "Y" ] && [ "$decision" != "y" ]; then
        echo -e "${GREEN}✓  Keeping existing certificate. Exiting.${NC}"
        exit 0
    fi
fi

# ─── Download recommended TLS parameters ───
echo -e "${CYAN}📥 Downloading recommended TLS parameters...${NC}"
if [ ! -e "$DATA_PATH/conf/options-ssl-nginx.conf" ] || [ ! -e "$DATA_PATH/conf/ssl-dhparams.pem" ]; then
    mkdir -p "$DATA_PATH/conf"
    curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf > "$DATA_PATH/conf/options-ssl-nginx.conf"
    curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot/certbot/ssl-dhparams.pem > "$DATA_PATH/conf/ssl-dhparams.pem"
    echo -e "${GREEN}✓  TLS parameters downloaded${NC}"
else
    echo -e "${GREEN}✓  TLS parameters already exist${NC}"
fi

# ─── Create dummy certificate ───
echo -e "${CYAN}🔑 Creating temporary self-signed certificate...${NC}"
CERT_PATH="$DATA_PATH/conf/live/$DOMAIN"
mkdir -p "$CERT_PATH"
docker compose run --rm --entrypoint "\
    openssl req -x509 -nodes -newkey rsa:$RSA_KEY_SIZE -days 1 \
    -keyout '/etc/letsencrypt/live/$DOMAIN/privkey.pem' \
    -out '/etc/letsencrypt/live/$DOMAIN/fullchain.pem' \
    -subj '/CN=localhost'" certbot
echo -e "${GREEN}✓  Temporary certificate created${NC}"

# ─── Start Nginx ───
echo -e "${CYAN}🚀 Starting Nginx with temporary certificate...${NC}"
docker compose up --force-recreate -d nginx
echo -e "${GREEN}✓  Nginx started${NC}"

# Wait for Nginx to be ready
echo -e "${CYAN}⏳ Waiting for Nginx to be ready...${NC}"
sleep 5

# ─── Delete dummy certificate ───
echo -e "${CYAN}🗑  Removing temporary certificate...${NC}"
docker compose run --rm --entrypoint "\
    rm -Rf /etc/letsencrypt/live/$DOMAIN && \
    rm -Rf /etc/letsencrypt/archive/$DOMAIN && \
    rm -Rf /etc/letsencrypt/renewal/$DOMAIN.conf" certbot
echo -e "${GREEN}✓  Temporary certificate removed${NC}"

# ─── Request real certificate ───
echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  📜 Requesting Let's Encrypt certificate...${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"

# Select staging or production
if [ $STAGING != "0" ]; then
    STAGING_ARG="--staging"
    echo -e "${YELLOW}⚠  Using STAGING environment (for testing)${NC}"
else
    STAGING_ARG=""
    echo -e "${GREEN}✓  Using PRODUCTION environment${NC}"
fi

docker compose run --rm --entrypoint "\
    certbot certonly --webroot -w /var/www/certbot \
    $STAGING_ARG \
    --email $EMAIL \
    --domain $DOMAIN \
    --rsa-key-size $RSA_KEY_SIZE \
    --agree-tos \
    --no-eff-email \
    --force-renewal" certbot

echo ""
echo -e "${GREEN}✓  Certificate obtained successfully!${NC}"

# ─── Reload Nginx ───
echo -e "${CYAN}🔄 Reloading Nginx with new certificate...${NC}"
docker compose exec nginx nginx -s reload
echo -e "${GREEN}✓  Nginx reloaded${NC}"

# ─── Done ───
echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  ✅ SSL Certificate Setup Complete!${NC}"
echo -e "${GREEN}  🌐 https://${DOMAIN} is now secured${NC}"
echo -e "${GREEN}  🔄 Auto-renewal is enabled (every 12 hours check)${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════════════${NC}"
echo ""
