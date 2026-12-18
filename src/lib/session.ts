import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { sql } from "./db";

const COOKIE_NAME = "demoboard_session";
const SESSION_DAYS = 7;

export type User = { id: number; username: string };

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql`INSERT INTO sessions (token, user_id, expires_at)
            VALUES (${token}, ${userId}, ${expiresAt.toISOString()})`;
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function deleteSession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) await sql`DELETE FROM sessions WHERE token = ${token}`;
  store.delete(COOKIE_NAME);
}

/** 로그인한 사용자를 반환하고, 없거나 만료됐으면 null */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  await io(); // 요청 시점에 DB를 조회한다는 것을 Next.js에 알림
  const rows = (await sql`
    SELECT u.id, u.username
      FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ${token} AND s.expires_at > now()`) as User[];
  return rows[0] ?? null;
}

/** 로그인이 필요한 곳에서 사용: 비로그인이면 /login 으로 이동 */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
