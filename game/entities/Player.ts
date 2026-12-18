import {
  BOMB_RANGE,
  GAME_HEIGHT,
  GAME_WIDTH,
  INVINCIBLE_TIME,
  PLAYER_HIT_RADIUS,
  PLAYER_MARGIN,
  PLAYER_SIZE,
  PLAYER_SPEED,
  SHOT_INTERVAL,
  SHOT_SPEED,
} from "../config";
import { lerp } from "../engine/Collision";
import type { Input } from "../engine/Input";
import { drawSprite, getSprite } from "../gfx/sprites";

export interface PlayerActions {
  fireShot(x: number, y: number, vx: number, vy: number): void;
  /** 폭탄을 투하한다. 이미 떠 있으면 false */
  dropBomb(fromX: number, fromY: number, targetX: number, targetY: number): boolean;
}

/** 플레이어 기체 (PRD 3.2). 8방향 이동, 샷/폭탄 홀드 시 자동 연사 */
export class Player {
  x = GAME_WIDTH / 2;
  y = GAME_HEIGHT - 80;
  prevX = this.x;
  prevY = this.y;
  readonly size = PLAYER_SIZE;
  readonly hitRadius = PLAYER_HIT_RADIUS;
  alive = true;
  /** 남은 무적 시간(초) */
  invincible = 0;
  /** 기울기 연출용: -1(왼쪽) ~ 1(오른쪽) */
  private bank = 0;
  private shotCooldown = 0;

  get reticleX() {
    return this.x;
  }
  get reticleY() {
    return this.y - BOMB_RANGE;
  }

  /** 리스폰. withInvincibility=false면 게임 시작 시 */
  reset(withInvincibility = false) {
    this.x = this.prevX = GAME_WIDTH / 2;
    this.y = this.prevY = GAME_HEIGHT - 80;
    this.bank = 0;
    this.shotCooldown = 0;
    this.alive = true;
    this.invincible = withInvincibility ? INVINCIBLE_TIME : 0;
  }

  update(dt: number, input: Input, actions: PlayerActions) {
    this.prevX = this.x;
    this.prevY = this.y;
    if (!this.alive) return;

    this.invincible = Math.max(0, this.invincible - dt);

    const move = input.moveVector();
    this.x += move.x * PLAYER_SPEED * dt;
    this.y += move.y * PLAYER_SPEED * dt;

    const half = this.size / 2;
    const minX = PLAYER_MARGIN + half;
    const maxX = GAME_WIDTH - PLAYER_MARGIN - half;
    // 조준기가 화면 안에 남도록 위쪽 이동 제한
    const minY = Math.max(PLAYER_MARGIN + half, BOMB_RANGE * 0.6);
    const maxY = GAME_HEIGHT - PLAYER_MARGIN - half;
    this.x = Math.max(minX, Math.min(maxX, this.x));
    this.y = Math.max(minY, Math.min(maxY, this.y));

    // 기울기는 입력 쪽으로 부드럽게 따라감
    this.bank += (move.x - this.bank) * Math.min(1, dt * 12);

    this.shotCooldown = Math.max(0, this.shotCooldown - dt);
    // 새로 누른 순간엔 쿨다운과 관계없이 바로 발사 → 연타가 연사보다 빠를 수 있음
    if (input.wasPressed("shot")) this.shotCooldown = 0;
    if (input.isHeld("shot") && this.shotCooldown <= 0) {
      const gunY = this.y - half;
      actions.fireShot(this.x - 6, gunY, 0, -SHOT_SPEED);
      actions.fireShot(this.x + 6, gunY, 0, -SHOT_SPEED);
      this.shotCooldown = SHOT_INTERVAL;
    }

    if (input.isHeld("bomb")) {
      actions.dropBomb(this.x, this.y, this.reticleX, this.reticleY);
    }
  }

  /** 조준기. locked=true면 지상 목표 위 */
  renderReticle(ctx: CanvasRenderingContext2D, alpha: number, locked: boolean) {
    if (!this.alive) return;
    const x = Math.round(lerp(this.prevX, this.x, alpha));
    const y = Math.round(lerp(this.prevY, this.y, alpha) - BOMB_RANGE);
    const s = 10;
    ctx.strokeStyle = locked ? "#f87171" : "rgba(226,232,240,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    // 네 귀퉁이 꺾쇠
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      ctx.moveTo(x + dx * s, y + dy * (s - 4));
      ctx.lineTo(x + dx * s, y + dy * s);
      ctx.lineTo(x + dx * (s - 4), y + dy * s);
    }
    ctx.stroke();
    if (locked) {
      ctx.fillStyle = "#f87171";
      ctx.fillRect(x - 1, y - 1, 3, 3);
    }
  }

  render(ctx: CanvasRenderingContext2D, alpha: number) {
    if (!this.alive) return;
    // 무적 중 깜빡임
    if (this.invincible > 0 && Math.floor(this.invincible * 15) % 2 === 0) return;

    const x = Math.round(lerp(this.prevX, this.x, alpha));
    const y = Math.round(lerp(this.prevY, this.y, alpha));
    const sprite = getSprite("player");
    // 기울어지면 날개 폭이 좁아 보이게
    const sx = 1 - Math.abs(this.bank) * 0.3;

    drawSprite(ctx, sprite.shadow, x + 12, y + 16, 0, sx);
    drawSprite(ctx, sprite.img, x, y, 0, sx);

    // 엔진 불꽃
    ctx.fillStyle = (performance.now() / 50) % 2 < 1 ? "#f97316" : "#facc15";
    ctx.fillRect(x - 2, y + sprite.h / 2, 4, 4 + Math.round(Math.random() * 2));
  }
}
