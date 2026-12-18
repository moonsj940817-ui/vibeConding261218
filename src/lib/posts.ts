import "server-only";
import { io } from "next/cache";
import { sql } from "./db";

export const PAGE_SIZE = 10;

// Neon 드라이버는 TIMESTAMPTZ 를 Date 로 돌려줍니다
type Timestamp = Date | string;

export type PostListItem = {
  id: number;
  title: string;
  username: string;
  views: number;
  created_at: Timestamp;
  comment_count: number;
};

export type Post = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  views: number;
  created_at: Timestamp;
  edited: boolean;
  username: string;
};

export type Comment = {
  id: number;
  user_id: number;
  username: string;
  content: string;
  created_at: Timestamp;
};

export async function listPosts(page: number, query: string) {
  await io();
  const where = query ? "WHERE p.title ILIKE $1 OR p.content ILIKE $1" : "";
  const args: unknown[] = query ? [`%${query}%`] : [];
  const n = args.length;

  const [countRows, posts] = await Promise.all([
    sql.query(`SELECT COUNT(*)::int AS total FROM posts p ${where}`, args),
    sql.query(
      `SELECT p.id, p.title, p.views, p.created_at, u.username,
              (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.id) AS comment_count
         FROM posts p JOIN users u ON u.id = p.user_id
         ${where}
        ORDER BY p.id DESC
        LIMIT $${n + 1} OFFSET $${n + 2}`,
      [...args, PAGE_SIZE, (page - 1) * PAGE_SIZE],
    ),
  ]);

  const total = (countRows[0] as { total: number }).total;
  return {
    posts: posts as PostListItem[],
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getPost(id: number): Promise<Post | undefined> {
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) return undefined;
  await io();
  const rows = await sql`
    SELECT p.id, p.user_id, p.title, p.content, p.views, p.created_at,
           p.updated_at > p.created_at + interval '1 second' AS edited,
           u.username
      FROM posts p JOIN users u ON u.id = p.user_id
     WHERE p.id = ${id}`;
  return rows[0] as Post | undefined;
}

export async function incrementViews(id: number) {
  await sql`UPDATE posts SET views = views + 1 WHERE id = ${id}`;
}

export async function listComments(postId: number): Promise<Comment[]> {
  await io();
  return (await sql`
    SELECT c.id, c.user_id, c.content, c.created_at, u.username
      FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.post_id = ${postId}
     ORDER BY c.id ASC`) as Comment[];
}

/** 한국 시간으로 표시 */
export function formatDate(value: Timestamp, withTime = false) {
  return new Date(value).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}
