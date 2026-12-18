import Link from "next/link";
import { SettingsDialog } from "@/components/SettingsDialog";
import { TitleHighScore } from "@/components/TitleHighScore";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function TitlePage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background p-6">
      <Card className="w-full max-w-sm text-center">
        <CardHeader>
          <CardTitle className="font-mono text-3xl tracking-widest">SKY STRIKER</CardTitle>
          <CardDescription>종스크롤 슈팅</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <TitleHighScore />
          <Button size="lg" nativeButton={false} render={<Link href="/play" />}>
            게임 시작
          </Button>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              nativeButton={false}
              render={<Link href="/ranking" />}
            >
              랭킹
            </Button>
            <div className="flex-1 *:w-full">
              <SettingsDialog />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            이동: 방향키/WASD · 샷: Z · 폭탄: X · 일시정지: Esc
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
