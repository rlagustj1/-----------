# ═══════════════════════════════════════════════════════════════
#  Cloudflare IP Range Updater (PowerShell Version)
#  Fetches the latest Cloudflare IP ranges and updates
#  the Nginx configuration file.
#
#  Usage: Run periodically via Task Scheduler (monthly recommended)
# ═══════════════════════════════════════════════════════════════

$ErrorActionPreference = "Stop"

$OUTPUT_FILE = "./nginx/cloudflare/cloudflare-ips.conf"

$content = @()
$content += "# Cloudflare IP Ranges - Real IP Restoration"
$content += "# Auto-generated on: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss UTC')"
$content += "# Source: https://www.cloudflare.com/ips/"
$content += ""

# IPv4
$content += "# --- Cloudflare IPv4 Ranges ---"
$ipv4 = (Invoke-WebRequest -Uri "https://www.cloudflare.com/ips-v4" -UseBasicParsing).Content.Trim() -split "`n"
foreach ($ip in $ipv4) {
    $ip = $ip.Trim()
    if ($ip) { $content += "set_real_ip_from $ip;" }
}

$content += ""

# IPv6
$content += "# --- Cloudflare IPv6 Ranges ---"
$ipv6 = (Invoke-WebRequest -Uri "https://www.cloudflare.com/ips-v6" -UseBasicParsing).Content.Trim() -split "`n"
foreach ($ip in $ipv6) {
    $ip = $ip.Trim()
    if ($ip) { $content += "set_real_ip_from $ip;" }
}

$content += ""
$content += "# Use CF-Connecting-IP header to get the real client IP"
$content += "real_ip_header CF-Connecting-IP;"

$content | Out-File -FilePath $OUTPUT_FILE -Encoding UTF8
Write-Host "✓ Cloudflare IP ranges updated: $OUTPUT_FILE" -ForegroundColor Green
Write-Host "  Don't forget to reload Nginx: docker compose exec nginx nginx -s reload" -ForegroundColor Yellow
