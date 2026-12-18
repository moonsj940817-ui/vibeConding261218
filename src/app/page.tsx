import Link from "next/link";
import { Suspense } from "react";
import { PenSquare, Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PAGE_SIZE, formatDate, listPosts } from "@/lib/posts";
import { getCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">자유게시판</h1>
        <p className="text-sm text-muted-foreground">자유롭게 글을 남겨보세요.</p>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">불러오는 중...</p>}>
        <Board searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Board({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const pageNum = Math.max(1, Number(sp.page) || 1);

  const user = await getCurrentUser();
  const { posts, total, totalPages } = await listPosts(pageNum, q);

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form action="/" className="flex w-full gap-2 sm:max-w-sm">
          <Input name="q" defaultValue={q} placeholder="제목·내용 검색" />
          <Button type="submit" variant="outline">
            <Search />
            검색
          </Button>
        </form>
        {user ? (
          <Link href="/posts/new" className={buttonVariants()}>
            <PenSquare />
            글쓰기
          </Link>
        ) : (
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            로그인 후 글쓰기
          </Link>
        )}
      </div>

      <div className="rounded-xl border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">번호</TableHead>
              <TableHead>제목</TableHead>
              <TableHead className="w-28">작성자</TableHead>
              <TableHead className="hidden w-28 sm:table-cell">작성일</TableHead>
              <TableHead className="hidden w-16 text-center sm:table-cell">조회</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  {q ? `"${q}"에 대한 검색 결과가 없습니다.` : "아직 게시글이 없습니다. 첫 글을 작성해보세요!"}
                </TableCell>
              </TableRow>
            ) : (
              posts.map((post, i) => (
                <TableRow key={post.id}>
                  <TableCell className="text-center text-muted-foreground">
                    {total - (pageNum - 1) * PAGE_SIZE - i}
                  </TableCell>
                  <TableCell className="max-w-0">
                    <Link
                      href={`/posts/${post.id}`}
                      className="flex items-center gap-2 font-medium hover:underline"
                    >
                      <span className="truncate">{post.title}</span>
                      {post.comment_count > 0 && (
                        <Badge variant="secondary">{post.comment_count}</Badge>
                      )}
                    </Link>
                  </TableCell>
                  <TableCell className="truncate">{post.username}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {formatDate(post.created_at)}
                  </TableCell>
                  <TableCell className="hidden text-center text-muted-foreground sm:table-cell">
                    {post.views}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <nav className="flex justify-center gap-1" aria-label="페이지">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={pageHref(p)}
              aria-current={p === pageNum ? "page" : undefined}
              className={cn(
                buttonVariants({ variant: p === pageNum ? "default" : "ghost", size: "icon" }),
              )}
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
