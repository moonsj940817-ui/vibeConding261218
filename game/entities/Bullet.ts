import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import type { Poolable } from "../engine/Pool";

/** 플레이어 샷. 공중 적에게만 판정 (PRD 6.3) */
export class Bullet implements Poolable {
  active = false;
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
  vx = 0;
  vy = 0;
  readonly w = 3;
  readonly h = 12;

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
    if (
      this.y + this.h < 0 ||
      this.y - this.h > GAME_HEIGHT ||
      this.x < -this.w ||
      this.x > GAME_WIDTH + this.w
    ) {
      this.active = false;
    }
  }

  render(ctx: CanvasRenderingContext2D, alpha: number) {
    const x = this.prevX + (this.x - this.prevX) * alpha;
    const y = this.prevY + (this.y - this.prevY) * alpha;
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(Math.round(x - this.w / 2), Math.round(y - this.h / 2), this.w, this.h);
  }
}
