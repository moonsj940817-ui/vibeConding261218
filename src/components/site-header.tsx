import Link from "next/link";
import { Suspense } from "react";
import { LogOut, MessagesSquare, UserRound } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";
import { logout } from "@/app/actions/auth";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <MessagesSquare className="size-5" />
          DemoBoard
        </Link>
        <Suspense fallback={<div className="h-8 w-32" />}>
          <UserNav />
        </Suspense>
      </div>
    </header>
  );
}

async function UserNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <nav className="flex items-center gap-2">
        <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
          로그인
        </Link>
        <Link href="/signup" className={buttonVariants()}>
          회원가입
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-3">
      <span className="flex items-center gap-1.5 text-sm">
        <UserRound className="size-4 text-muted-foreground" />
        <strong>{user.username}</strong>님
      </span>
      <form action={logout}>
        <Button type="submit" variant="outline" size="sm">
          <LogOut />
          로그아웃
        </Button>
      </form>
    </nav>
  );
}
