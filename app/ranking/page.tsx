import type { Metadata } from "next";
import Link from "next/link";
import { RankingTable } from "@/components/RankingTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Ranking · SKY STRIKER",
};

export default function RankingPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center font-mono text-2xl tracking-widest">RANKING</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <RankingTable />
          <div className="flex gap-2">
            <Button className="flex-1" nativeButton={false} render={<Link href="/play" />}>
              게임 시작
            </Button>
            <Button variant="outline" className="flex-1" nativeButton={false} render={<Link href="/" />}>
              타이틀로
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
