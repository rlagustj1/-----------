# 🚀 OriginEx Deployment Guide

## 아키텍처 개요

```
                    ┌──────────────┐
  Client ──────►   │  Cloudflare   │   (DNS Proxy + DDoS Protection)
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │    Nginx      │   :80 (redirect) / :443 (SSL)
                    │  + Security   │   HSTS, CSP, X-Frame-Options
                    │  + Headers    │   Rate Limiting, Gzip
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │   Next.js     │   :3000 (internal only)
                    │   App         │   OneReport / OneConcept
                    └──────────────┘
```

## 파일 구조

```
originex/
├── docker-compose.yml              # 서비스 오케스트레이션
├── Dockerfile                       # Next.js 앱 빌드
├── init-letsencrypt.sh             # SSL 인증서 초기 발급 스크립트
├── update-cloudflare-ips.sh        # CF IP 범위 업데이트 스크립트
├── nginx/
│   ├── conf.d/
│   │   └── default.conf            # 메인 Nginx 설정
│   ├── snippets/
│   │   ├── ssl-params.conf         # SSL/TLS 최적화
│   │   ├── security-headers.conf   # 보안 헤더 모음
│   │   └── proxy-params.conf       # 리버스 프록시 파라미터
│   └── cloudflare/
│       └── cloudflare-ips.conf     # Cloudflare 실제 IP 복원
├── certbot/                        # (자동 생성) SSL 인증서 저장
│   ├── conf/                       # Let's Encrypt 설정 + 인증서
│   └── www/                        # ACME 챌린지 파일
└── .env                            # 환경변수
```

## 배포 절차

### 1단계: 사전 준비

#### Cloudflare DNS 설정

1. Cloudflare 대시보드에서 `originex.phyedu.net` A 레코드 추가
2. **Proxy 상태**: 처음에는 🔶 **DNS Only** (인증서 발급 시 필요)
3. 서버 IP를 A 레코드에 설정

#### 서버 환경 변수

```bash
# .env 파일 확인 & 수정
vi .env

# 필요한 변수들:
DOMAIN=originex.phyedu.net
CERT_EMAIL=admin@phyedu.net
DATABASE_URL=mysql://...
```

### 2단계: SSL 인증서 발급

```bash
# 스크립트에 실행 권한 부여
chmod +x init-letsencrypt.sh

# 테스트 모드로 먼저 실행 (Rate Limit 방지)
STAGING=1 ./init-letsencrypt.sh

# 성공 확인 후 실제 인증서 발급
./init-letsencrypt.sh
```

### 3단계: 전체 서비스 시작

```bash
# 모든 서비스 빌드 & 시작
docker compose up -d --build

# 로그 확인
docker compose logs -f
```

### 4단계: Cloudflare Proxy 활성화

1. 인증서 발급 성공 확인 후
2. Cloudflare 대시보드에서 🟧 **Proxied** 로 변경
3. **SSL/TLS 모드**: `Full (Strict)` 설정

## Cloudflare SSL/TLS 설정

| 설정 항목                | 권장값                         |
| ------------------------ | ------------------------------ |
| SSL/TLS 모드             | **Full (Strict)**              |
| Always Use HTTPS         | ✅ 활성화                      |
| Minimum TLS Version      | TLS 1.2                        |
| Opportunistic Encryption | ✅ 활성화                      |
| TLS 1.3                  | ✅ 활성화                      |
| Automatic HTTPS Rewrites | ✅ 활성화                      |
| HSTS                     | ✅ 활성화 (Nginx에서도 설정됨) |

## 보안 헤더 목록

| 헤더                           | 값                                             | 역할               |
| ------------------------------ | ---------------------------------------------- | ------------------ |
| `Strict-Transport-Security`    | `max-age=63072000; includeSubDomains; preload` | HTTPS 강제         |
| `X-Frame-Options`              | `SAMEORIGIN`                                   | 클릭재킹 방지      |
| `X-Content-Type-Options`       | `nosniff`                                      | MIME 스니핑 방지   |
| `Referrer-Policy`              | `strict-origin-when-cross-origin`              | 리퍼러 제어        |
| `Permissions-Policy`           | `camera=(), microphone=(), ...`                | 브라우저 기능 제한 |
| `Content-Security-Policy`      | (Next.js 최적화된 CSP)                         | XSS 방지           |
| `Cross-Origin-Opener-Policy`   | `same-origin`                                  | 교차 출처 격리     |
| `Cross-Origin-Resource-Policy` | `same-origin`                                  | 리소스 보호        |

## 유지보수

### 인증서 갱신

- **자동**: Certbot 컨테이너가 12시간마다 갱신 체크
- **수동**: `docker compose run --rm certbot renew`

### Cloudflare IP 범위 업데이트

```bash
chmod +x update-cloudflare-ips.sh
./update-cloudflare-ips.sh
docker compose exec nginx nginx -s reload
```

### 로그 확인

```bash
# Nginx 로그
docker compose logs nginx

# 앱 로그
docker compose logs app

# Certbot 로그
docker compose logs certbot
```

### Nginx 설정 테스트

```bash
docker compose exec nginx nginx -t
```

## 트러블슈팅

### 인증서 발급 실패

1. Cloudflare Proxy가 **DNS Only** 모드인지 확인
2. 포트 80이 열려있는지 확인: `sudo lsof -i :80`
3. 도메인이 서버 IP로 정상 resolve 되는지 확인: `dig originex.phyedu.net`

### 502 Bad Gateway

1. Next.js 앱이 정상 실행 중인지 확인: `docker compose logs app`
2. 컨테이너 네트워크 확인: `docker compose exec nginx ping app`

### CSP 관련 에러

- `security-headers.conf`의 CSP 정책을 수정하여 필요한 도메인 허용
- 브라우저 콘솔에서 차단된 리소스 확인 후 추가
