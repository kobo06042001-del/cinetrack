// Prisma CLI가 .env.local/.env를 모두 읽도록 명시적으로 로드한다.
import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

// prisma generate는 DB 접속 없이 클라이언트만 생성하므로 placeholder로도 동작한다.
const databaseUrl =
  process.env["DATABASE_URL"] || "postgresql://placeholder:placeholder@localhost:5432/placeholder";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
