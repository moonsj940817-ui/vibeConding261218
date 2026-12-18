import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { circleHit, lerp } from "../engine/Collision";
import type { BossConfig } from "../stages/types";
import type { World } from "./World";

/** 보스 수치 (PRD 3.3) */
export const BOSS_CORE_SCORE = 5000;
export const BOSS_TURRET_SCORE = 200;
export const BOSS_STOP_Y = 200; // 이 위치에 오면 스크롤 감속
export const BOSS_TIME_LIMIT = 25; // 초. 넘기면 통과
export const BOSS_SLOW_SCROLL = 8; // 보스전 중 스크롤 속도(px/초)

interface Part {
  dx: number;
  dy: number;
  alive: boolean;
  fireTimer: number;
  aim: number;
}

type BossState = "enter" | "fight" | "leaving" | "destroyed";

/**
 * 지상 거대 요새 (PRD 3.3). 포대 파츠 4개 + 코어.
 * 모두 폭탄으로만 공격 가능하며, 코어를 부수면 격파.
 */
export class Boss {
  active = false;
  state: BossState = "enter";
  x = GAME_WIDTH / 2;
  y = -90;
  prevY = -90;
  coreHp = 3;
  maxCoreHp = 3;
  private fireInterval = 1.6;
  readonly coreRadius = 16;
  readonly partRadius = 11;
  /** fight 상태에서 남은 시간 */
  timeLeft = BOSS_TIME_LIMIT;
  private t = 0;
  private flash = 0;
  private parts: Part[] = [];

  spawn(config: BossConfig) {
    this.active = true;
    this.maxCoreHp = config.coreHp;
    this.fireInterval = config.fireInterval;
    this.state = "enter";
    this.x = GAME_WIDTH / 2;
    this.y = this.prevY = -90;
    this.coreHp = config.coreHp;
    this.timeLeft = BOSS_TIME_LIMIT;
    this.t = 0;
    this.flash = 0;
    this.parts = [
      [-56, -40],
      [56, -40],
      [-56, 40],
      [56, 40],
    ].map(([dx, dy], i) => ({ dx, dy, alive: true, fireTimer: 1 + i * 0.35, aim: Math.PI / 2 }));
  }

  /** 지금 지면 스크롤을 얼마나 느리게 할지. null이면 기본 속도 */
  get scrollOverride(): number | null {
    if (!this.active) return null;
    return this.state === "fight" ? BOSS_SLOW_SCROLL : null;
  }

  /** 격파 연출 중 폭발 위치를 돌려받기 위한 콜백 */
  update(dt: number, world: World, onExplode: (x: number, y: number, size: number) => void) {
    if (!this.active) return;
    this.prevY = this.y;
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.y += world.scrollSpeed * dt;

    if (this.state === "enter" && this.y >= BOSS_STOP_Y) {
      this.state = "fight";
      this.t = 0;
    }

    if (this.state === "fight") {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) this.state = "leaving";

      const enraged = this.parts.every((p) => !p.alive);
      for (const p of this.parts) {
        if (!p.alive) continue;
        const px = this.x + p.dx;
        const py = this.y + p.dy;
        p.aim = Math.atan2(world.playerY - py, world.playerX - px);
        p.fireTimer -= dt;
        if (p.fireTimer <= 0 && world.playerAlive) {
          world.fireAimed(px, py);
          p.fireTimer = this.fireInterval;
        }
      }
      // 포대를 모두 잃으면 코어가 직접 3방향 탄을 쏜다
      if (enraged && Math.floor((this.t - dt) / 1.2) !== Math.floor(this.t / 1.2)) {
        for (const s of [-0.25, 0, 0.25]) world.fireAimed(this.x, this.y, undefined, s);
      }
    }

    if (this.state === "destroyed") {
      // 1.5초 동안 연쇄 폭발
      if (this.t < 1.5 && Math.floor((this.t - dt) / 0.12) !== Math.floor(this.t / 0.12)) {
        onExplode(
          this.x + (Math.random() - 0.5) * 140,
          this.y + (Math.random() - 0.5) * 110,
          18 + Math.random() * 20,
        );
      }
    }

    if (this.y > GAME_HEIGHT + 120) this.active = false;
  }

  /** 폭탄 착탄 판정. 얻은 점수를 돌려준다 */
  bombAt(x: number, y: number, radius: number, onExplode: (x: number, y: number, size: number) => void) {
    if (!this.active || this.state === "destroyed" || this.state === "leaving") return 0;
    let score = 0;
    for (const p of this.parts) {
      if (p.alive && circleHit(x, y, radius, this.x + p.dx, this.y + p.dy, this.partRadius)) {
        p.alive = false;
        score += BOSS_TURRET_SCORE;
        onExplode(this.x + p.dx, this.y + p.dy, 22);
      }
    }
    if (circleHit(x, y, radius, this.x, this.y, this.coreRadius)) {
      this.coreHp--;
      this.flash = 0.12;
      if (this.coreHp <= 0) {
        score += BOSS_CORE_SCORE;
        this.state = "destroyed";
        this.t = 0;
        for (const p of this.parts) p.alive = false;
        onExplode(this.x, this.y, 48);
      }
    }
    return score;
  }

  /** 조준기 아래에 공격 가능한 부위가 있는지 */
  targetAt(x: number, y: number, radius: number) {
    if (!this.active || this.state === "destroyed" || this.state === "leaving") return false;
    if (circleHit(x, y, radius, this.x, this.y, this.coreRadius)) return true;
    return this.parts.some(
      (p) => p.alive && circleHit(x, y, radius, this.x + p.dx, this.y + p.dy, this.partRadius),
    );
  }

  get defeated() {
    return this.state === "destroyed";
  }

  render(ctx: CanvasRenderingContext2D, alpha: number) {
    if (!this.active) return;
    const x = Math.round(this.x);
    const y = Math.round(lerp(this.prevY, this.y, alpha));
    const dead = this.state === "destroyed";

    ctx.save();
    ctx.translate(x, y);

    // 본체: 팔각형 요새
    ctx.fillStyle = dead ? "#27272a" : "#475569";
    ctx.beginPath();
    const w = 84;
    const h = 66;
    const c = 22;
    ctx.moveTo(-w + c, -h);
    ctx.lineTo(w - c, -h);
    ctx.lineTo(w, -h + c);
    ctx.lineTo(w, h - c);
    ctx.lineTo(w - c, h);
    ctx.lineTo(-w + c, h);
    ctx.lineTo(-w, h - c);
    ctx.lineTo(-w, -h + c);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = dead ? "#3f3f46" : "#94a3b8";
    ctx.lineWidth = 3;
    ctx.stroke();

    // 내부 홈
    ctx.strokeStyle = dead ? "#18181b" : "#334155";
    ctx.lineWidth = 2;
    ctx.strokeRect(-w + 14, -h + 14, (w - 14) * 2, (h - 14) * 2);

    // 포대 파츠
    for (const p of this.parts) {
      ctx.save();
      ctx.translate(p.dx, p.dy);
      if (p.alive) {
        ctx.fillStyle = "#71717a";
        ctx.beginPath();
        ctx.arc(0, 0, this.partRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(p.aim);
        ctx.fillStyle = "#18181b";
        ctx.fillRect(0, -2, this.partRadius + 5, 4);
      } else {
        ctx.fillStyle = "#18181b";
        ctx.beginPath();
        ctx.arc(0, 0, this.partRadius - 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 코어: 남은 체력에 따라 색, 맥동
    if (!dead) {
      const pulse = 1 + Math.sin(this.t * 6) * 0.12;
      // 체력이 줄수록 청록 → 주황 → 빨강
      const ratio = this.coreHp / this.maxCoreHp;
      const color = ratio > 0.67 ? "#22d3ee" : ratio > 0.34 ? "#f97316" : "#ef4444";
      ctx.fillStyle = this.flash > 0 ? "#ffffff" : color;
      ctx.beginPath();
      ctx.arc(0, 0, this.coreRadius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.coreRadius + 4, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#0a0a0a";
      ctx.beginPath();
      ctx.arc(0, 0, this.coreRadius + 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
