import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { lerp } from "../engine/Collision";
import type { Poolable } from "../engine/Pool";
import { drawSprite, getSprite } from "../gfx/sprites";
import type { World } from "./World";

/** 공중 적 4종 (PRD 3.3). 샷으로만 처치 가능 */
export type AirKind = "scout" | "sweeper" | "hunter" | "spinner";

export const AIR_STATS: Record<AirKind, { hp: number; score: number; radius: number }> = {
  scout: { hp: 1, score: 100, radius: 10 },
  sweeper: { hp: 1, score: 150, radius: 10 },
  hunter: { hp: 2, score: 300, radius: 11 },
  spinner: { hp: 6, score: 500, radius: 14 },
};

export class AirEnemy implements Poolable {
  active = false;
  kind: AirKind = "scout";
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
  hp = 1;
  radius = 10;
  score = 0;

  private t = 0;
  private baseX = 0;
  private heading = Math.PI / 2; // 아래쪽
  private phase = 0; // spinner: 0 하강, 1 정지·사격, 2 이탈
  private stopY = 160;
  private fired = 0;
  private flash = 0;
  private dir = 1;

  init(kind: AirKind, x: number, y: number) {
    const s = AIR_STATS[kind];
    this.kind = kind;
    this.x = this.prevX = this.baseX = x;
    this.y = this.prevY = y;
    this.hp = s.hp;
    this.radius = s.radius;
    this.score = s.score;
    this.t = 0;
    this.heading = Math.PI / 2;
    this.phase = 0;
    this.stopY = 120 + Math.random() * 100;
    this.fired = 0;
    this.flash = 0;
    this.dir = x < GAME_WIDTH / 2 ? 1 : -1;
  }

  /** 피격. 격파되면 true */
  hit(dmg = 1) {
    this.hp -= dmg;
    this.flash = 0.06;
    return this.hp <= 0;
  }

  update(dt: number, world: World) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt);

    switch (this.kind) {
      case "scout":
        // 직선 하강, 화면 상단 근처에서 한 번 조준 사격
        this.y += 150 * dt;
        if (this.fired === 0 && this.t > 0.7 && this.y < GAME_HEIGHT * 0.6) {
          world.fireAimed(this.x, this.y);
          this.fired = 1;
        }
        break;

      case "sweeper":
        // 사인파 궤적
        this.y += 110 * dt;
        this.x = this.baseX + Math.sin(this.t * 3) * 70 * this.dir;
        break;

      case "hunter": {
        // 처음 2.5초 동안 플레이어 쪽으로 선회 추적, 이후 직진
        if (this.t < 2.5 && world.playerAlive) {
          const target = Math.atan2(world.playerY - this.y, world.playerX - this.x);
          let diff = target - this.heading;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          const maxTurn = 1.8 * dt;
          this.heading += Math.max(-maxTurn, Math.min(maxTurn, diff));
        }
        const speed = 150;
        this.x += Math.cos(this.heading) * speed * dt;
        this.y += Math.sin(this.heading) * speed * dt;
        break;
      }

      case "spinner":
        if (this.phase === 0) {
          this.y += 120 * dt;
          if (this.y >= this.stopY) {
            this.phase = 1;
            this.t = 0;
          }
        } else if (this.phase === 1) {
          // 0.5초, 1.3초에 원형 탄막
          const rings = [0.5, 1.3];
          if (this.fired < rings.length && this.t >= rings[this.fired]) {
            const n = 12;
            const offset = this.fired * (Math.PI / n);
            for (let i = 0; i < n; i++) {
              world.fireAngle(this.x, this.y, offset + (i / n) * Math.PI * 2, 130);
            }
            this.fired++;
          }
          if (this.t > 2.2) this.phase = 2;
        } else {
          this.y -= 160 * dt;
        }
        break;
    }

    const m = 48;
    const leftUpward = this.kind === "spinner" && this.phase === 2 && this.y < -m;
    if (
      leftUpward ||
      this.y > GAME_HEIGHT + m ||
      this.x < -m * 2 ||
      this.x > GAME_WIDTH + m * 2 ||
      (this.kind === "hunter" && this.y < -m && this.t > 1)
    ) {
      this.active = false;
    }
  }

  render(ctx: CanvasRenderingContext2D, alpha: number) {
    const x = lerp(this.prevX, this.x, alpha);
    const y = lerp(this.prevY, this.y, alpha);
    const sprite = getSprite(this.kind);
    const img = this.flash > 0 ? sprite.white : sprite.img;

    // 공중 적은 지면에 그림자를 드리운다
    const rot =
      this.kind === "hunter" ? this.heading - Math.PI / 2 : this.kind === "spinner" ? this.t * 6 : 0;
    drawSprite(ctx, sprite.shadow, x + 10, y + 14, rot);
    drawSprite(ctx, img, x, y, rot);
  }
}
