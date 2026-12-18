"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Game, type GameOptions } from "@/game/Game";
import { GAME_HEIGHT, GAME_WIDTH } from "@/game/config";

interface Props {
  /** 마운트 시점의 옵션 (이후 변경은 game.setOptions로) */
  initialOptions: () => GameOptions;
  onReady: (game: Game | null) => void;
  crt?: boolean;
}

/** 캔버스를 마운트하고 게임 루프를 시작/정지한다. 화면에 맞춰 확대 */
export function GameCanvas({ initialOptions, onReady, crt = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  // 항상 최신 props를 쓰되, 바뀌어도 게임을 다시 만들지 않도록 Effect Event로 감싼다
  const createOptions = useEffectEvent(() => initialOptions());
  const notifyReady = useEffectEvent((game: Game | null) => onReady(game));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new Game(canvas, createOptions());
    game.start();
    notifyReady(game);
    // 개발 중 콘솔에서 상태를 살펴볼 수 있게 노출
    const w = window as unknown as { __game?: Game };
    if (process.env.NODE_ENV === "development") w.__game = game;
    return () => {
      notifyReady(null);
      game.destroy();
      if (w.__game === game) delete w.__game;
    };
  }, []);

  useEffect(() => {
    const fit = () => {
      const fit = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
      // 1배 이상이면 정수배(픽셀 선명도), 창이 더 작으면 비율대로 축소
      setScale(fit >= 1 ? Math.floor(fit) : fit);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div className="relative" style={{ width: GAME_WIDTH * scale, height: GAME_HEIGHT * scale }}>
      <canvas
        ref={canvasRef}
        width={GAME_WIDTH}
        height={GAME_HEIGHT}
        className="block size-full bg-black [image-rendering:pixelated]"
      />
      {crt && (
        // CRT 스캔라인 필터 (PRD 7)
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to bottom, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) 1px, transparent 1px, transparent 3px)",
            boxShadow: "inset 0 0 80px rgba(0,0,0,0.65)",
          }}
        />
      )}
    </div>
  );
}
