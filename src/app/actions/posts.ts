"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { getPost } from "@/lib/posts";
import { requireUser } from "@/lib/session";

export type PostFormState = { error?: string; title?: string; content?: string };

function readPostForm(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  let error: string | undefined;
  if (!title) error = "제목을 입력해주세요.";
  else if (title.length > 100) error = "제목은 100자 이내로 입력해주세요.";
  else if (!content) error = "내용을 입력해주세요.";
  return { title, content, error };
}

export async function createPost(_prev: PostFormState, formData: FormData): Promise<PostFormState> {
  const user = await requireUser();
  const { title, content, error } = readPostForm(formData);
  if (error) return { error, title, content };

  const [row] = await sql`
    INSERT INTO posts (user_id, title, content)
    VALUES (${user.id}, ${title}, ${content})
    RETURNING id`;

  revalidatePath("/", "layout");
  redirect(`/posts/${row.id}`);
}

export async function updatePost(
  postId: number,
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const user = await requireUser();
  const post = await getPost(postId);
  if (!post) return { error: "게시글을 찾을 수 없습니다." };
  if (post.user_id !== user.id) return { error: "본인이 작성한 글만 수정할 수 있습니다." };

  const { title, content, error } = readPostForm(formData);
  if (error) return { error, title, content };

  await sql`
    UPDATE posts SET title = ${title}, content = ${content}, updated_at = now()
     WHERE id = ${postId} AND user_id = ${user.id}`;

  revalidatePath("/", "layout");
  redirect(`/posts/${postId}`);
}

export async function deletePost(postId: number) {
  const user = await requireUser();
  const post = await getPost(postId);
  if (!post || post.user_id !== user.id) return;

  await sql`DELETE FROM posts WHERE id = ${postId} AND user_id = ${user.id}`;
  revalidatePath("/", "layout");
  redirect("/");
}

export async function addComment(postId: number, formData: FormData) {
  const user = await requireUser();
  const content = String(formData.get("content") ?? "").trim();
  if (!content || !(await getPost(postId))) return;

  await sql`
    INSERT INTO comments (post_id, user_id, content)
    VALUES (${postId}, ${user.id}, ${content.slice(0, 1000)})`;
  revalidatePath("/", "layout");
}

export async function deleteComment(commentId: number) {
  const user = await requireUser();
  await sql`DELETE FROM comments WHERE id = ${commentId} AND user_id = ${user.id}`;
  revalidatePath("/", "layout");
}
