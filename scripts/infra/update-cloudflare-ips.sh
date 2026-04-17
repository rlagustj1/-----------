#!/bin/bash

# ═══════════════════════════════════════════════════════════════
#  Cloudflare IP Range Updater
#  Fetches the latest Cloudflare IP ranges and updates
#  the Nginx configuration file.
#
#  Usage: Run periodically via cron (monthly recommended)
#    0 0 1 * * /path/to/update-cloudflare-ips.sh
# ═══════════════════════════════════════════════════════════════

set -e

OUTPUT_FILE="./nginx/cloudflare/cloudflare-ips.conf"

echo "# Cloudflare IP Ranges — Real IP Restoration" > "$OUTPUT_FILE"
echo "# Auto-generated on: $(date -u +"%Y-%m-%d %H:%M:%S UTC")" >> "$OUTPUT_FILE"
echo "# Source: https://www.cloudflare.com/ips/" >> "$OUTPUT_FILE"
echo "" >> "$OUTPUT_FILE"

echo "# ─── Cloudflare IPv4 Ranges ───" >> "$OUTPUT_FILE"
for ip in $(curl -s https://www.cloudflare.com/ips-v4); do
    echo "set_real_ip_from $ip;" >> "$OUTPUT_FILE"
done

echo "" >> "$OUTPUT_FILE"
echo "# ─── Cloudflare IPv6 Ranges ───" >> "$OUTPUT_FILE"
for ip in $(curl -s https://www.cloudflare.com/ips-v6); do
    echo "set_real_ip_from $ip;" >> "$OUTPUT_FILE"
done

echo "" >> "$OUTPUT_FILE"
echo "# Use CF-Connecting-IP header to get the real client IP" >> "$OUTPUT_FILE"
echo "real_ip_header CF-Connecting-IP;" >> "$OUTPUT_FILE"

echo "✓ Cloudflare IP ranges updated: $OUTPUT_FILE"
echo "  Don't forget to reload Nginx: docker compose exec nginx nginx -s reload"
