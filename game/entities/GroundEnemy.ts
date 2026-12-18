import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { lerp } from "../engine/Collision";
import type { Poolable } from "../engine/Pool";
import type { World } from "./World";

/** 지상 적 3종 (PRD 3.3). 폭탄으로만 처치 가능, 플레이어와 충돌하지 않음 */
export type GroundKind = "turret" | "tank" | "radar" | "secret";

export const GROUND_STATS: Record<GroundKind, { score: number; radius: number }> = {
  turret: { score: 200, radius: 12 },
  tank: { score: 300, radius: 12 },
  radar: { score: 1000, radius: 16 },
  /** 숨겨진 보너스: 보이지 않고 공격하지 않는다 */
  secret: { score: 2000, radius: 10 },
};

export class GroundEnemy implements Poolable {
  active = false;
  kind: GroundKind = "turret";
  /** false면 격파되어 잔해만 남은 상태 (판정 없음) */
  alive = true;
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
  vx = 0;
  radius = 12;
  score = 0;

  private t = 0;
  private fireTimer = 0;
  private aim = Math.PI / 2;

  init(kind: GroundKind, x: number, y: number, vx = 0) {
    const s = GROUND_STATS[kind];
    this.kind = kind;
    this.alive = true;
    this.x = this.prevX = x;
    this.y = this.prevY = y;
    this.vx = vx;
    this.radius = s.radius;
    this.score = s.score;
    this.t = 0;
    this.fireTimer = 0.8 + Math.random() * 1.2;
    this.aim = Math.PI / 2;
  }

  destroy() {
    this.alive = false;
    this.vx = 0;
  }

  update(dt: number, world: World) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.t += dt;
    // 지면과 함께 스크롤
    this.y += world.scrollSpeed * dt;

    if (this.alive) {
      this.x += this.vx * dt;

      if (this.kind === "turret" || this.kind === "tank") {
        this.aim = Math.atan2(world.playerY - this.y, world.playerX - this.x);
        this.fireTimer -= dt;
        // 화면 위쪽 ~ 중간에 있을 때만 사격 (플레이어 바로 옆에서 쏘지 않도록)
        const inRange = this.y > 24 && this.y < GAME_HEIGHT - 160;
        if (this.fireTimer <= 0 && inRange && world.playerAlive) {
          world.fireAimed(this.x, this.y);
          this.fireTimer = this.kind === "turret" ? 1.6 : 2.2;
        }
      }

      // 전차는 화면 끝에서 방향 전환
      if (this.kind === "tank") {
        if ((this.x < world.groundMinX && this.vx < 0) || (this.x > GAME_WIDTH - 24 && this.vx > 0)) {
          this.vx = -this.vx;
        }
      }
    }

    if (this.y > GAME_HEIGHT + 40) this.active = false;
  }

  render(ctx: CanvasRenderingContext2D, alpha: number) {
    const x = Math.round(lerp(this.prevX, this.x, alpha));
    const y = Math.round(lerp(this.prevY, this.y, alpha));
    const r = this.radius;

    if (this.kind === "secret") {
      if (this.alive) return; // 숨겨져 있음
      // 발견된 보너스 표식
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
      ctx.fillStyle = "#fde68a";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("2000", x, y + 12);
      ctx.textAlign = "start";
      return;
    }

    if (!this.alive) {
      // 잔해 (크레이터)
      ctx.fillStyle = "#1a1a1a";
      ctx.beginPath();
      ctx.ellipse(x, y, r + 2, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3f3f46";
      ctx.beginPath();
      ctx.ellipse(x - 2, y - 1, r * 0.5, r * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    switch (this.kind) {
      case "turret":
        // 팔각 받침 + 조준 포신
        ctx.fillStyle = "#52525b";
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = "#a1a1aa";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(this.aim);
        ctx.fillStyle = "#27272a";
        ctx.fillRect(0, -2, r + 4, 4);
        break;

      case "tank":
        // 차체 + 포탑
        ctx.fillStyle = "#3f6212";
        ctx.fillRect(-r, -r * 0.75, r * 2, r * 1.5);
        ctx.fillStyle = "#1c1917";
        ctx.fillRect(-r, -r * 0.75, r * 2, 3);
        ctx.fillRect(-r, r * 0.75 - 3, r * 2, 3);
        ctx.fillStyle = "#65a30d";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(this.aim);
        ctx.fillStyle = "#1c1917";
        ctx.fillRect(0, -2, r + 2, 4);
        break;

      case "radar": {
        // 기지 + 회전하는 안테나
        ctx.fillStyle = "#334155";
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.strokeRect(-r + 2, -r + 2, r * 2 - 4, r * 2 - 4);
        const w = Math.cos(this.t * 3) * (r - 3);
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.abs(w) + 1, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(-2, -2, 4, 4);
        break;
      }
    }
    ctx.restore();
  }
}
