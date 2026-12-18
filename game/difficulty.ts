/** 난이도 (PRD 3.6): 적 탄속과 시작 잔기를 조정한다 */
export type Difficulty = "easy" | "normal" | "hard";

export const DIFFICULTIES: Record<
  Difficulty,
  { label: string; lives: number; bulletSpeed: number }
> = {
  easy: { label: "Easy", lives: 5, bulletSpeed: 0.8 },
  normal: { label: "Normal", lives: 3, bulletSpeed: 1 },
  hard: { label: "Hard", lives: 2, bulletSpeed: 1.25 },
};

export const DIFFICULTY_ORDER: Difficulty[] = ["easy", "normal", "hard"];
