import type { AirKind } from "../entities/AirEnemy";
import type { GroundKind } from "../entities/GroundEnemy";

/** 스폰 이벤트. at = 누적 스크롤 거리(px)가 이 값에 도달하면 실행 */
export type SpawnEvent =
  | {
      at: number;
      type: "air";
      kind: AirKind;
      x: number;
      /** 편대 기수 (기본 1) */
      count?: number;
      /** 편대 간 시간 간격(초) */
      interval?: number;
      /** 편대 간 x 간격(px) */
      dx?: number;
    }
  | { at: number; type: "ground"; kind: GroundKind; x: number; vx?: number }
  | { at: number; type: "boss" };

export interface StageTheme {
  /** 바탕 타일 */
  base: string;
  /** 체크무늬 타일 */
  alt: string;
  /** 장식 (나무, 바위 등) */
  deco: string;
  decoDensity: number;
  /** 화면 왼쪽의 바다 (해안 스테이지). coast = 평균 해안선 x, amp = 굴곡 */
  water?: { color: string; wave: string; sand: string; coast: number; amp: number };
}

/** 스테이지별 보스 세기 */
export interface BossConfig {
  coreHp: number;
  /** 포대 사격 간격(초) */
  fireInterval: number;
}

export interface StageDef {
  id: number;
  name: string;
  theme: StageTheme;
  /** 사망 시 재개 지점 (오름차순, 0 포함) */
  checkpoints: number[];
  boss: BossConfig;
  events: SpawnEvent[];
}
