"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DIFFICULTIES, DIFFICULTY_ORDER, type Difficulty } from "@/game/difficulty";
import { RANKING_SIZE, useRanking, useSettings } from "@/lib/storage";

const dateFmt = new Intl.DateTimeFormat("ko-KR", { month: "2-digit", day: "2-digit" });

/** 난이도별 랭킹 (PRD 5) */
export function RankingTable() {
  const ranking = useRanking();
  const settings = useSettings();
  // 처음엔 현재 설정된 난이도 탭을 보여준다
  const [tab, setTab] = useState<Difficulty | null>(null);

  return (
    <Tabs value={tab ?? settings.difficulty} onValueChange={(v) => setTab(v as Difficulty)}>
      <TabsList className="w-full">
        {DIFFICULTY_ORDER.map((d) => (
          <TabsTrigger key={d} value={d}>
            {DIFFICULTIES[d].label}
          </TabsTrigger>
        ))}
      </TabsList>
      {DIFFICULTY_ORDER.map((d) => (
        <TabsContent key={d} value={d}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 text-right">#</TableHead>
                <TableHead>이름</TableHead>
                <TableHead className="text-right">점수</TableHead>
                <TableHead className="text-right">스테이지</TableHead>
                <TableHead className="text-right">날짜</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono">
              {Array.from({ length: RANKING_SIZE }, (_, i) => {
                const e = ranking[d][i];
                return (
                  <TableRow key={i} className={i === 0 && e ? "text-amber-400" : undefined}>
                    <TableCell className="text-right">{i + 1}</TableCell>
                    <TableCell>{e?.name ?? "---"}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {e ? e.score.toLocaleString() : "-"}
                    </TableCell>
                    <TableCell className="text-right">{e?.stage ?? "-"}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {e ? dateFmt.format(new Date(e.date)) : ""}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TabsContent>
      ))}
    </Tabs>
  );
}
