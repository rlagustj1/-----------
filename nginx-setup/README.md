# 🪟 Nginx 세팅 가이드 (Windows Edition)

> 원본 Linux 가이드를 Windows 환경에 맞게 변환한 버전

---

## 📌 사전 준비

- Python 3 + pip 설치 완료 ✅
- certbot + certbot-nginx 설치 완료 ✅ (`pip install certbot certbot-nginx`)

---

## 🚀 세팅 방법

### 1. Nginx 다운로드 & 설치

```powershell
# winget으로 설치 (공식 nginxinc 패키지 지정)
winget install nginxinc.nginx

# 설치 경로 (winget 기본):
# C:\Users\<유저>\AppData\Local\Microsoft\WinGet\Packages\nginxinc.nginx_Microsoft.Winget.Source_8wekyb3d8bbwe\nginx-1.29.4
```

> ⚠️ winget에 nginx가 2개 있음 → 반드시 `nginxinc.nginx`로 지정!

### 2. 폴더 구조 생성

```powershell
# Nginx 경로 변수 설정
$NGINX = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\nginxinc.nginx_Microsoft.Winget.Source_8wekyb3d8bbwe\nginx-1.29.4"

# sites-available 폴더 생성 (Linux의 /etc/nginx/sites-available 대응)
New-Item -ItemType Directory -Force -Path "$NGINX\conf\sites-available"
```

### 3. Config Generator 사용

`nginx-config-generator.html` 파일을 브라우저에서 열어서:
1. ✅ 리버스 프록시 켜기
2. 🔧 포트 설정 (예: `http://localhost:3000`)
3. 🌐 도메인 입력 (예: `ppapman.hair`)
4. ☁️ Cloudflare 사용 시 체크
5. 🛡️ Security Headers 체크
6. 📋 아래에서 config 복사

### 4. Cloudflare DNS 세팅

Cloudflare Dashboard에서:
- **A 레코드** → 서버 공인 IP로 설정
- **프록시 상태** → 주황색 구름 (Proxied) 활성화

### 5. Config 파일 저장

```powershell
# 메모장으로 config 파일 생성 (도메인명은 알아서 수정)
notepad "$NGINX\conf\sites-available\ppapman.hair.conf"
```

Generator에서 복사한 config를 붙여넣기하고 저장.

### 6. nginx.conf에 include 추가

```powershell
notepad "$NGINX\conf\nginx.conf"
```

`http { }` 블록 안에 아래 줄 추가:
```nginx
http {
    # ... 기존 설정 ...

    # 사이트별 설정 파일 포함 (경로는 본인 설치 위치에 맞게 수정)
    include conf/sites-available/*.conf;
}
```

> ⚠️ **주의**: nginx.conf에서 경로는 **슬래시(`/`)** 또는 **이중 백슬래시(`\\`)** 사용

### 7. 설정 테스트

```powershell
C:\nginx\nginx.exe -t
```

`successful`이라고 뜨면 성공 ✅
아니면 1번부터 다시 확인 😅

### 8. 인증서 발급 (SSL)

**관리자 권한 PowerShell**에서 실행:

```powershell
# 방법 1: standalone (nginx 잠시 중지 필요)
& "$NGINX\nginx.exe" -s stop
certbot certonly --standalone -d ppapman.hair
& "$NGINX\nginx.exe"

# 방법 2: webroot (nginx 실행 중 가능)
certbot certonly --webroot -w "$NGINX\html\ppapman.hair" -d ppapman.hair
```

인증서 발급 후 config에 SSL 설정 추가:
```nginx
server {
    listen 443 ssl;
    server_name ppapman.hair;

    ssl_certificate     C:/Certbot/live/ppapman.hair/fullchain.pem;
    ssl_certificate_key C:/Certbot/live/ppapman.hair/privkey.pem;

    # ... 나머지 설정 ...
}

# HTTP → HTTPS 리다이렉트
server {
    listen 80;
    server_name ppapman.hair;
    return 301 https://$host$request_uri;
}
```

### 9. Nginx 시작 / 재시작

```powershell
# 시작 (최초)
& "$NGINX\nginx.exe"

# 설정 변경 후 재적용 (재시작 없이)
& "$NGINX\nginx.exe" -s reload

# 완전 종료
& "$NGINX\nginx.exe" -s stop

# 강제 종료
& "$NGINX\nginx.exe" -s quit
```

---

## 🔄 인증서 자동 갱신

```powershell
# 수동 갱신 테스트
certbot renew --dry-run

# Windows 작업 스케줄러로 자동 갱신 등록
# 1) PowerShell 관리자 권한에서:
$action = New-ScheduledTaskAction -Execute "certbot" -Argument "renew --quiet"
$trigger = New-ScheduledTaskTrigger -Daily -At "3:00AM"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable
Register-ScheduledTask -TaskName "Certbot Auto Renew" -Action $action -Trigger $trigger -Settings $settings -RunLevel Highest
```

---

## ⚡ 빠른 명령어 모음 (Linux → Windows 대응)

| Linux | Windows (PowerShell) |
|---|---|
| `sudo nano /etc/nginx/sites-available/도메인.conf` | `notepad C:\nginx\conf\sites-available\도메인.conf` |
| `sudo ln -s .../available .../enabled` | include로 대체 (Windows에 심볼릭 링크 불필요) |
| `sudo nginx -t` | `nginx -t` |
| `sudo systemctl restart nginx` | `nginx -s reload` |
| `sudo certbot -d 도메인 --nginx` | `certbot certonly --standalone -d 도메인` |
| `sudo systemctl enable nginx` | 작업 스케줄러 또는 NSSM으로 서비스 등록 |

---

## 🛡️ Host 헤더 문제 해결

> 리버스 프록시에서 request header의 Host가 `localhost`로 들어오는 문제

Config Generator를 사용하면 자동으로 포함되지만, 수동 설정 시:

```nginx
location / {
    proxy_pass http://localhost:3000;
    proxy_set_header Host            $host;
    proxy_set_header X-Forwarded-For $remote_addr;
}
```

---

## 🔧 Nginx를 Windows 서비스로 등록 (선택)

NSSM(Non-Sucking Service Manager)을 사용:

```powershell
# NSSM 설치
winget install nssm

# Nginx를 서비스로 등록
nssm install nginx "$NGINX\nginx.exe"
nssm set nginx AppDirectory "$NGINX"

# 서비스 시작
nssm start nginx
```

이러면 Windows 부팅 시 자동으로 Nginx가 시작됨.
