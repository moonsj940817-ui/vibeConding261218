import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PostForm } from "@/components/post-form";
import { updatePost } from "@/app/actions/posts";
import { getPost } from "@/lib/posts";
import { requireUser } from "@/lib/session";

export default function EditPostPage({ params }: PageProps<"/posts/[id]/edit">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">글 수정</h1>
      <Suspense fallback={null}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: { params: PageProps<"/posts/[id]/edit">["params"] }) {
  const { id } = await params;
  const user = await requireUser();
  const post = await getPost(Number(id));
  if (!post) notFound();
  if (post.user_id !== user.id) redirect(`/posts/${post.id}`);

  return (
    <PostForm
      action={updatePost.bind(null, post.id)}
      initial={{ title: post.title, content: post.content }}
      submitLabel="수정 완료"
      cancelHref={`/posts/${post.id}`}
    />
  );
}
