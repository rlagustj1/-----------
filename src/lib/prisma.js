import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";

/**
 * Prisma Client 싱글톤 패턴
 * - Next.js 개발 환경: 핫 리로드 시 새 인스턴스 생성을 방지하기 위해 global에 캐싱
 * - 프로덕션 환경: 서버 프로세스 재시작 전까지 동일 인스턴스 유지 (커넥션 풀 재활용)
 */

const globalForPrisma = globalThis;

function createPrismaClient() {
  const adapter = new PrismaMariaDb({
    host: process.env.DATABASE_HOST,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    port: parseInt(process.env.DATABASE_PORT || "3306"),
    connectionLimit: 5,
  });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["query"] : [],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// 항상 global에 저장하여 어떤 환경에서도 싱글톤 보장
// (serverless 재사용, 개발 핫 리로드 모두 대응)
globalForPrisma.prisma = prisma;
