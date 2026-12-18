import type { Poolable } from "../engine/Pool";

/** 폭발 이펙트. ground=true면 지면에 붙어 함께 스크롤된다 */
export class Explosion implements Poolable {
  active = false;
  x = 0;
  y = 0;
  size = 16;
  ground = false;
  private t = 0;
  private duration = 0.4;

  start(x: number, y: number, size: number, ground: boolean) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.ground = ground;
    this.t = 0;
    this.duration = 0.3 + size / 80;
  }

  update(dt: number, scrollSpeed: number) {
    this.t += dt;
    if (this.ground) this.y += scrollSpeed * dt;
    if (this.t >= this.duration) this.active = false;
  }

  render(ctx: CanvasRenderingContext2D) {
    const p = this.t / this.duration;
    const r = this.size * (0.4 + p * 0.8);
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = p < 0.3 ? "#fef9c3" : "#fb923c";
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 1.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
