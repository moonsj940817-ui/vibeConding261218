"use client";

import { useSyncExternalStore } from "react";
import type { Difficulty } from "@/game/difficulty";

/**
 * localStorage 래퍼 (PRD 2, 6.1). 설정과 랭킹을 저장한다.
 * React에서는 useSettings / useRanking 훅으로 구독한다.
 */

const SETTINGS_KEY = "skystriker.settings.v1";
const RANKING_KEY = "skystriker.ranking.v1";
const CHANGE_EVENT = "skystriker:storage";

export const RANKING_SIZE = 10;

export interface Settings {
  difficulty: Difficulty;
  /** 0~100 */
  volume: number;
  sfx: boolean;
  bgm: boolean;
  crt: boolean;
  /** 화면 흔들림 (PRD 8 접근성) */
  shake: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  difficulty: "normal",
  volume: 70,
  sfx: true,
  bgm: true,
  crt: false,
  shake: true,
};

export interface RankEntry {
  name: string;
  score: number;
  /** 도달 스테이지 표기, 예: "1" 또는 "1-2" */
  stage: string;
  date: string;
}

export type Ranking = Record<Difficulty, RankEntry[]>;

const EMPTY_RANKING: Ranking = { easy: [], normal: [], hard: [] };

// ── 저수준 읽기/쓰기 (같은 값이면 같은 객체를 돌려줘야 useSyncExternalStore가 안정적) ──
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return fallback;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw) {
    try {
      value = { ...fallback, ...JSON.parse(raw) } as T;
    } catch {
      value = fallback;
    }
  }
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 사생활 보호 모드 등으로 저장이 막혀도 게임은 계속
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(CHANGE_EVENT, cb);
  window.addEventListener("storage", cb); // 다른 탭에서 바뀐 경우
  return () => {
    window.removeEventListener(CHANGE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// ── 설정 ────────────────────────────────────────
export function getSettings(): Settings {
  return read(SETTINGS_KEY, DEFAULT_SETTINGS);
}

export function updateSettings(patch: Partial<Settings>) {
  write(SETTINGS_KEY, { ...getSettings(), ...patch });
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings, () => DEFAULT_SETTINGS);
}

// ── 랭킹 ────────────────────────────────────────
export function getRanking(): Ranking {
  return read(RANKING_KEY, EMPTY_RANKING);
}

export function useRanking(): Ranking {
  return useSyncExternalStore(subscribe, getRanking, () => EMPTY_RANKING);
}

export function getHighScore(difficulty: Difficulty) {
  return getRanking()[difficulty][0]?.score ?? 0;
}

/** 이 점수가 랭킹에 들어가는지 */
export function qualifies(difficulty: Difficulty, score: number) {
  if (score <= 0) return false;
  const list = getRanking()[difficulty];
  return list.length < RANKING_SIZE || score > list[list.length - 1].score;
}

/** 랭킹에 추가하고 몇 위인지(1부터) 돌려준다. 순위 밖이면 null */
export function addRankEntry(difficulty: Difficulty, entry: RankEntry): number | null {
  const ranking = getRanking();
  const list = [...ranking[difficulty], entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, RANKING_SIZE);
  const rank = list.indexOf(entry);
  write(RANKING_KEY, { ...ranking, [difficulty]: list });
  return rank >= 0 ? rank + 1 : null;
}
