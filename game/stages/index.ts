import { stage1 } from "./stage1";
import { stage2 } from "./stage2";
import { stage3 } from "./stage3";
import type { StageDef } from "./types";

/** 스테이지 순서 (PRD 3.4): 숲 → 사막 → 해안 기지, 이후 난이도를 올려 루프 */
export const STAGES: StageDef[] = [stage1, stage2, stage3];
