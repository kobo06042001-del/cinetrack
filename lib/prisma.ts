import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const sqliteUrl = process.cwd().endsWith("cinetrack")
  ? "file:./prisma/dev.db"
  : "file:./cinetrack/prisma/dev.db";
process.env.DATABASE_URL = sqliteUrl;
const adapter = new PrismaBetterSqlite3({ url: sqliteUrl });

// 개발 환경에서 PrismaClient 중복 생성을 방지한다.
export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
