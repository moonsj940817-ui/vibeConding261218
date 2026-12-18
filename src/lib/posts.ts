import "server-only";
import { io } from "next/cache";
import { db } from "./db";

export const PAGE_SIZE = 10;

export type PostListItem = {
  id: number;
  title: string;
  username: string;
  views: number;
  created_at: string;
  comment_count: number;
};

export type Post = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  views: number;
  created_at: string;
  updated_at: string;
  username: string;
};

export type Comment = {
  id: number;
  user_id: number;
  username: string;
  content: string;
  created_at: string;
};

export async function listPosts(page: number, query: string) {
  await io();
  const like = `%${query}%`;
  const where = query ? "WHERE p.title LIKE ? OR p.content LIKE ?" : "";
  const args = query ? [like, like] : [];

  const { total } = db
    .prepare(`SELECT COUNT(*) AS total FROM posts p ${where}`)
    .get(...args) as { total: number };

  const posts = db
    .prepare(
      `SELECT p.id, p.title, p.views, p.created_at, u.username,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
         FROM posts p JOIN users u ON u.id = p.user_id
         ${where}
        ORDER BY p.id DESC
        LIMIT ? OFFSET ?`,
    )
    .all(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE) as PostListItem[];

  return { posts, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getPost(id: number): Promise<Post | undefined> {
  await io();
  return db
    .prepare(
      `SELECT p.*, u.username FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
    )
    .get(id) as Post | undefined;
}

export function incrementViews(id: number) {
  db.prepare("UPDATE posts SET views = views + 1 WHERE id = ?").run(id);
}

export async function listComments(postId: number): Promise<Comment[]> {
  await io();
  return db
    .prepare(
      `SELECT c.id, c.user_id, c.content, c.created_at, u.username
         FROM comments c JOIN users u ON u.id = c.user_id
        WHERE c.post_id = ? ORDER BY c.id ASC`,
    )
    .all(postId) as Comment[];
}

/** SQLite UTC 문자열 → 한국 시간 표시 */
export function formatDate(value: string, withTime = false) {
  const d = new Date(value.replace(" ", "T") + "Z");
  return d.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}
