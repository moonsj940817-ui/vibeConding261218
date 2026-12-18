import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Pencil, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { DeletePostButton } from "@/components/delete-post-button";
import { addComment, deleteComment } from "@/app/actions/posts";
import { formatDate, getPost, incrementViews, listComments } from "@/lib/posts";
import { getCurrentUser } from "@/lib/session";

export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        <ArrowLeft />
        목록으로
      </Link>
      <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중...</p>}>
        <PostDetail params={params} />
      </Suspense>
    </div>
  );
}

async function PostDetail({ params }: { params: PageProps<"/posts/[id]">["params"] }) {
  const { id } = await params;
  const postId = Number(id);
  const user = await getCurrentUser();

  if (!Number.isInteger(postId) || !(await getPost(postId))) notFound();
  incrementViews(postId);
  const post = (await getPost(postId))!;
  const comments = await listComments(postId);
  const isOwner = user?.id === post.user_id;

  return (
    <>
      <article className="rounded-xl border bg-background">
        <header className="space-y-3 p-6">
          <h1 className="text-2xl font-bold tracking-tight break-words">{post.title}</h1>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="font-medium text-foreground">{post.username}</span>
              <span>{formatDate(post.created_at, true)}</span>
              {post.updated_at !== post.created_at && <span>(수정됨)</span>}
              <span className="flex items-center gap-1">
                <Eye className="size-4" />
                {post.views}
              </span>
            </div>
            {isOwner && (
              <div className="flex gap-2">
                <Link
                  href={`/posts/${post.id}/edit`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <Pencil />
                  수정
                </Link>
                <DeletePostButton postId={post.id} />
              </div>
            )}
          </div>
        </header>
        <Separator />
        <div className="min-h-40 p-6 leading-7 whitespace-pre-wrap break-words">
          {post.content}
        </div>
      </article>

      <section className="space-y-4 rounded-xl border bg-background p-6">
        <h2 className="font-semibold">댓글 {comments.length}</h2>

        {comments.length > 0 && (
          <ul className="divide-y">
            {comments.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">{c.username}</span>
                    <span className="text-muted-foreground">
                      {formatDate(c.created_at, true)}
                    </span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap break-words">{c.content}</p>
                </div>
                {user?.id === c.user_id && (
                  <form action={deleteComment.bind(null, c.id)}>
                    <Button type="submit" variant="ghost" size="icon-sm" aria-label="댓글 삭제">
                      <Trash2 />
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}

        {user ? (
          <form action={addComment.bind(null, post.id)} className="space-y-2">
            <Textarea name="content" placeholder="댓글을 입력하세요" maxLength={1000} required />
            <div className="flex justify-end">
              <Button type="submit">댓글 등록</Button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            댓글을 작성하려면{" "}
            <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
              로그인
            </Link>
            하세요.
          </p>
        )}
      </section>
    </>
  );
}
