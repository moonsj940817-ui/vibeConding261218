import "server-only";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL 환경 변수가 없습니다. .env.local 을 확인하세요.");
}

/**
 * Neon(PostgreSQL) 쿼리 함수.
 * - 태그드 템플릿: await sql`SELECT * FROM posts WHERE id = ${id}`
 * - 동적 SQL:     await sql.query("SELECT ... WHERE id = $1", [id])
 * 테이블은 `npm run db:setup` 으로 생성합니다.
 */
export const sql = neon(process.env.DATABASE_URL);
