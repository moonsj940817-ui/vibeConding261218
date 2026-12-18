"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DIFFICULTIES, type Difficulty } from "@/game/difficulty";
import { addRankEntry, qualifies } from "@/lib/storage";

interface Props {
  score: number;
  stage: string;
  difficulty: Difficulty;
  onRestart: () => void;
}

/** 게임오버 + 이니셜 입력 (PRD 5) */
export function GameOverPanel({ score, stage, difficulty, onRestart }: Props) {
  // 패널이 뜬 시점에 랭킹 진입 여부를 고정
  const [canRank] = useState(() => qualifies(difficulty, score));
  const [name, setName] = useState("");
  const [rank, setRank] = useState<number | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rank !== null || name.trim().length === 0) return;
    const r = addRankEntry(difficulty, {
      name: name.trim().toUpperCase(),
      score,
      stage,
      date: new Date().toISOString(),
    });
    setRank(r ?? 0);
  };

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
      <Card className="w-full max-w-xs text-center">
        <CardHeader>
          <CardTitle className="font-mono text-2xl tracking-widest">GAME OVER</CardTitle>
          <CardDescription>
            {DIFFICULTIES[difficulty].label} · STAGE {stage}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="font-mono text-3xl tabular-nums">{score.toLocaleString()}</p>

          {canRank && rank === null && (
            <form onSubmit={submit} className="flex flex-col gap-2">
              <label htmlFor="initials" className="text-sm text-muted-foreground">
                랭킹에 들었어요! 이니셜을 입력하세요
              </label>
              <div className="flex gap-2">
                <Input
                  id="initials"
                  autoFocus
                  autoComplete="off"
                  maxLength={3}
                  value={name}
                  onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase())}
                  placeholder="AAA"
                  className="text-center font-mono tracking-[0.5em] uppercase"
                />
                <Button type="submit" disabled={name.length === 0}>
                  등록
                </Button>
              </div>
            </form>
          )}
          {rank !== null && rank > 0 && (
            <p className="text-sm font-medium text-amber-400">{rank}위로 등록했어요</p>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          <Button className="w-full" autoFocus={!canRank} onClick={onRestart}>
            다시 하기
          </Button>
          <div className="flex w-full gap-2">
            <Button
              variant="outline"
              className="flex-1"
              nativeButton={false}
              render={<Link href="/ranking" />}
            >
              랭킹
            </Button>
            <Button variant="ghost" className="flex-1" nativeButton={false} render={<Link href="/" />}>
              타이틀로
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
