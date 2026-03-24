import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

// Next.js는 .env.local을 자동 로드하지만, tsx 등 독립 스크립트에서는 수동 로드가 필요하다.
// override: true → .env에서 빈 값이 먼저 잡혀도 .env.local 값으로 덮어쓴다.
loadEnv({ path: ".env.local", override: true });

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pool?: Pool;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL이 없습니다. Neon 대시보드의 연결 문자열을 .env.local 또는 Vercel 환경 변수에 설정하세요.",
    );
  }
  // Vercel 서버리스에서는 풀 크기를 작게 유지한다.
  const max = process.env.VERCEL ? 1 : 10;
  const pool = new Pool({ connectionString, max });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

// 개발(HMR)에서 인스턴스 중복 생성을 막고, 프로덕션에서도 가능한 한 풀을 재사용한다.
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
