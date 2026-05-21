FROM node:22-alpine AS base

# 1. Install dependencies only when needed
FROM base AS deps
# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

# Enable corepack for pnpm
RUN corepack enable && corepack prepare pnpm@10.30.2 --activate

# Install dependencies based on the preferred package manager
COPY package.json pnpm-lock.yaml* ./
RUN pnpm i --frozen-lockfile

# 2. Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Enable corepack for pnpm in builder stage too
RUN corepack enable && corepack prepare pnpm@10.30.2 --activate

# 빌드 시점에 DATABASE_URL이 제공되지 않을 경우를 대비한 가짜 주소 (기본값)
# PrismaConfigEnvError를 방지하기 위함이며, 실제 런타임에는 환경 변수를 통해 실제 주소를 주입받습니다.
ARG DATABASE_URL="mysql://placeholder:3306/db"
ARG OPENAI_API_KEY="sk-placeholder-api-key-for-build-purposes"

# Generate Prisma Client
RUN DATABASE_URL=$DATABASE_URL pnpm exec prisma generate

# Build the application
RUN OPENAI_API_KEY=$OPENAI_API_KEY pnpm run build

# 3. Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
# ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Set correct permissions
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Optional: Copy prisma schema if you need it for runtime migrations
# COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# server.js is created by next build from the standalone output
CMD ["node", "server.js"]
