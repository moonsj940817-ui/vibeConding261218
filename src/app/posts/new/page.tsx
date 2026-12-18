import type { Metadata } from "next";
import { Suspense } from "react";
import { PostForm } from "@/components/post-form";
import { createPost } from "@/app/actions/posts";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "글쓰기 | DemoBoard" };

export default function NewPostPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">글쓰기</h1>
      <Suspense fallback={null}>
        <NewPostForm />
      </Suspense>
    </div>
  );
}

async function NewPostForm() {
  await requireUser();
  return <PostForm action={createPost} submitLabel="등록" cancelHref="/" />;
}
