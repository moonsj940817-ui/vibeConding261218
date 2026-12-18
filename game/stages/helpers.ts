import { GAME_WIDTH } from "../config";
import type { SpawnEvent } from "./types";

// 스테이지 배치용 헬퍼. at은 누적 스크롤 거리(px), 40px ≈ 1초

export const scouts = (at: number, x: number, count = 4, dx = 28): SpawnEvent => ({
  at,
  type: "air",
  kind: "scout",
  x,
  count,
  dx,
  interval: 0.2,
});

export const sweepers = (at: number, x: number, count = 3): SpawnEvent => ({
  at,
  type: "air",
  kind: "sweeper",
  x,
  count,
  interval: 0.35,
});

export const hunter = (at: number, x: number): SpawnEvent => ({ at, type: "air", kind: "hunter", x });
export const spinner = (at: number, x: number): SpawnEvent => ({ at, type: "air", kind: "spinner", x });
export const turret = (at: number, x: number): SpawnEvent => ({ at, type: "ground", kind: "turret", x });
export const radar = (at: number, x: number): SpawnEvent => ({ at, type: "ground", kind: "radar", x });
/** 숨겨진 보너스 (PRD 3.3): 보이지 않으며 정확히 폭격하면 2,000점 */
export const secret = (at: number, x: number): SpawnEvent => ({ at, type: "ground", kind: "secret", x });

/** 전차. minX를 주면 그 x부터 출발 (해안 스테이지에서 바다를 피할 때) */
export const tank = (at: number, fromLeft: boolean, minX = 30): SpawnEvent => ({
  at,
  type: "ground",
  kind: "tank",
  x: fromLeft ? minX : GAME_WIDTH - 30,
  vx: fromLeft ? 45 : -45,
});

export const boss = (at: number): SpawnEvent => ({ at, type: "boss" });
