"use client";

import { DIFFICULTIES } from "@/game/difficulty";
import { useRanking, useSettings } from "@/lib/storage";

/** 타이틀 화면의 현재 난이도 + 최고 점수 */
export function TitleHighScore() {
  const { difficulty } = useSettings();
  const top = useRanking()[difficulty][0];
  return (
    <p className="font-mono text-sm text-muted-foreground">
      {DIFFICULTIES[difficulty].label} · HI{" "}
      <span className="text-amber-400 tabular-nums">{(top?.score ?? 0).toLocaleString()}</span>
      {top && ` (${top.name})`}
    </p>
  );
}
