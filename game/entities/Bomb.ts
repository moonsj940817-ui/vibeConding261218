import { BOMB_FLIGHT_TIME } from "../config";
import { lerp } from "../engine/Collision";

/**
 * 폭탄 (PRD 3.2). 투하 순간의 조준 지점으로 날아가 착탄한다.
 * 조준 지점은 지면에 고정되므로 스크롤과 함께 내려온다. 한 번에 1발만 존재.
 */
export class Bomb {
  active = false;
  private sx = 0;
  private sy = 0;
  /** 착탄 지점 (지면 좌표) */
  tx = 0;
  ty = 0;
  private t = 0;

  drop(fromX: number, fromY: number, targetX: number, targetY: number) {
    this.active = true;
    this.sx = fromX;
    this.sy = fromY;
    this.tx = targetX;
    this.ty = targetY;
    this.t = 0;
  }

  /** 착탄하면 true를 돌려준다 */
  update(dt: number, scrollSpeed: number): boolean {
    if (!this.active) return false;
    this.t += dt;
    this.ty += scrollSpeed * dt;
    if (this.t >= BOMB_FLIGHT_TIME) {
      this.active = false;
      return true;
    }
    return false;
  }

  render(ctx: CanvasRenderingContext2D) {
    if (!this.active) return;
    const p = Math.min(1, this.t / BOMB_FLIGHT_TIME);
    const x = lerp(this.sx, this.tx, p);
    const y = lerp(this.sy, this.ty, p);
    // 떨어질수록 작아짐
    const r = 5 - p * 2.5;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(x, y, r + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
