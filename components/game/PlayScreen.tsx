"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Game, GameOptions } from "@/game/Game";
import { getHighScore, getSettings, useSettings } from "@/lib/storage";
import { GameCanvas } from "./GameCanvas";
import { GameOverPanel } from "./GameOverPanel";
import { PauseDialog } from "./PauseDialog";

type Over = { score: number; stage: string; difficulty: GameOptions["difficulty"]; id: number };

function currentOptions(): GameOptions {
  const { difficulty, volume, sfx, bgm, shake } = getSettings();
  return { difficulty, hiScore: getHighScore(difficulty), volume, sfx, bgm, shake };
}

/** 게임 캔버스 + UI 오버레이(일시정지, 게임오버, 토스트)를 묶는다 */
export function PlayScreen() {
  const settings = useSettings();
  const [game, setGame] = useState<Game | null>(null);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState<Over | null>(null);

  useEffect(() => {
    if (!game) return;
    const offs = [
      game.events.on("pause", ({ paused }) => setPaused(paused)),
      game.events.on("gameover", ({ score, stage }) =>
        setOver({ score, stage, difficulty: currentOptions().difficulty, id: Date.now() }),
      ),
      game.events.on("extend", () => toast.success("1UP!", { duration: 1500 })),
      game.events.on("highscore", ({ score }) =>
        toast("하이스코어 갱신!", { description: score.toLocaleString(), duration: 2000 }),
      ),
      game.events.on("stageclear", ({ stage, bossDestroyed }) =>
        toast(`STAGE ${stage} CLEAR`, {
          description: bossDestroyed ? "요새 격파 +5,000" : "요새를 통과했어요",
          duration: 2500,
        }),
      ),
    ];
    return () => offs.forEach((off) => off());
  }, [game]);

  // 페이지를 떠났다 돌아오면(Next의 Activity 보존) 게임은 새로 만들어지지만
  // 이 컴포넌트의 상태는 남아 있으므로, 새 게임이 붙을 때 UI 상태도 초기화한다
  const handleReady = useCallback((g: Game | null) => {
    setGame(g);
    setPaused(false);
    setOver(null);
  }, []);

  // 사운드·흔들림 설정은 진행 중인 판에도 바로 반영 (난이도는 다음 판부터)
  useEffect(() => {
    game?.setOptions({
      volume: settings.volume,
      sfx: settings.sfx,
      bgm: settings.bgm,
      shake: settings.shake,
    });
  }, [game, settings.volume, settings.sfx, settings.bgm, settings.shake]);

  const resume = useCallback(() => game?.setPaused(false), [game]);

  const restart = useCallback(() => {
    if (!game) return;
    // 설정에서 난이도를 바꿨을 수 있으니 매 판 다시 읽는다
    game.setOptions(currentOptions());
    game.newGame();
    setPaused(false);
    setOver(null);
  }, [game]);

  return (
    <div className="relative">
      <GameCanvas initialOptions={currentOptions} onReady={handleReady} crt={settings.crt} />
      <PauseDialog open={paused && !over} onResume={resume} onRestart={restart} />
      {over && (
        <GameOverPanel
          key={over.id}
          score={over.score}
          stage={over.stage}
          difficulty={over.difficulty}
          onRestart={restart}
        />
      )}
    </div>
  );
}
