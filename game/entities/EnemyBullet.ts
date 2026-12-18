import { ENEMY_BULLET_RADIUS, GAME_HEIGHT, GAME_WIDTH } from "../config";
import { lerp } from "../engine/Collision";
import type { Poolable } from "../engine/Pool";

/** 적 탄. 플레이어에게만 판정 (PRD 6.3) */
export class EnemyBullet implements Poolable {
  active = false;
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
  vx = 0;
  vy = 0;
  readonly radius = ENEMY_BULLET_RADIUS;

  fire(x: number, y: number, vx: number, vy: number) {
    this.x = this.prevX = x;
    this.y = this.prevY = y;
    this.vx = vx;
    this.vy = vy;
  }

  update(dt: number) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const m = 8;
    if (this.x < -m || this.x > GAME_WIDTH + m || this.y < -m || this.y > GAME_HEIGHT + m) {
      this.active = false;
    }
  }

  render(ctx: CanvasRenderingContext2D, alpha: number) {
    const x = lerp(this.prevX, this.x, alpha);
    const y = lerp(this.prevY, this.y, alpha);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc(x, y, this.radius + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff1f2";
    ctx.beginPath();
    ctx.arc(x, y, this.radius - 1, 0, Math.PI * 2);
    ctx.fill();
  }
}
