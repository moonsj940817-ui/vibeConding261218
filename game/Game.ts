import {
  BOMB_BLAST_RADIUS,
  ENEMY_BULLET_POOL_SIZE,
  ENEMY_BULLET_SPEED,
  ENEMY_POOL_SIZE,
  EXPLOSION_POOL_SIZE,
  EXTEND_EVERY,
  EXTEND_FIRST,
  GAME_HEIGHT,
  GAME_WIDTH,
  GROUND_POOL_SIZE,
  RESPAWN_DELAY,
  SCROLL_SPEED,
  SHOT_POOL_SIZE,
  SHOT_RADIUS,
} from "./config";
import { DIFFICULTIES, type Difficulty } from "./difficulty";
import { AudioEngine } from "./engine/Audio";
import { circleHit } from "./engine/Collision";
import { Emitter } from "./engine/Emitter";
import { GameLoop } from "./engine/GameLoop";
import { Input } from "./engine/Input";
import { Pool } from "./engine/Pool";
import { AirEnemy, type AirKind } from "./entities/AirEnemy";
import { Bomb } from "./entities/Bomb";
import { BOSS_TIME_LIMIT, Boss } from "./entities/Boss";
import { Bullet } from "./entities/Bullet";
import { EnemyBullet } from "./entities/EnemyBullet";
import { Explosion } from "./entities/Explosion";
import { GroundEnemy, type GroundKind } from "./entities/GroundEnemy";
import { Player, type PlayerActions } from "./entities/Player";
import type { World } from "./entities/World";
import { STAGES } from "./stages";
import type { StageDef } from "./stages/types";
import { Scroller } from "./world/Scroller";
import { Spawner, type SpawnTarget } from "./world/Spawner";

type Phase = "playing" | "dying" | "stageclear" | "gameover";

export interface GameOptions {
  difficulty: Difficulty;
  /** 이 난이도의 현재 최고 점수 (HUD 표시, 갱신 알림용) */
  hiScore: number;
  /** 사운드 (0~100, 켜기/끄기) */
  volume: number;
  sfx: boolean;
  bgm: boolean;
  /** 화면 흔들림 */
  shake: boolean;
}

/** 엔진 → UI 이벤트 (PRD 6.2) */
export type GameEvents = {
  pause: { paused: boolean };
  gameover: { score: number; stage: string };
  extend: { lives: number };
  highscore: { score: number };
  stageclear: { stage: string; bossDestroyed: boolean };
};

const BANNER_TIME = 2.5;
const STAGE_CLEAR_TIME = 4;
/** 루프마다 적 탄속 증가율 (PRD 3.4, 3.6) */
const LOOP_BULLET_SPEEDUP = 0.2;

/**
 * 게임 본체. React에 의존하지 않는다 (PRD 6.2).
 * M4: 스테이지 타임라인, 체크포인트, 보스, 스테이지 클리어/루프.
 */
export class Game implements World, SpawnTarget, PlayerActions {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly loop: GameLoop;
  readonly input = new Input();
  readonly events = new Emitter<GameEvents>();
  readonly audio: AudioEngine;

  private readonly player = new Player();
  private readonly shots = new Pool(SHOT_POOL_SIZE, () => new Bullet());
  private readonly bomb = new Bomb();
  private readonly airEnemies = new Pool(ENEMY_POOL_SIZE, () => new AirEnemy());
  private readonly groundEnemies = new Pool(GROUND_POOL_SIZE, () => new GroundEnemy());
  private readonly enemyBullets = new Pool(ENEMY_BULLET_POOL_SIZE, () => new EnemyBullet());
  private readonly explosions = new Pool(EXPLOSION_POOL_SIZE, () => new Explosion());
  private readonly boss = new Boss();
  private readonly spawner = new Spawner();
  private readonly scroller: Scroller;

  private stageIndex = 0;
  /** 전체 스테이지를 몇 바퀴 돌았는지 */
  loopCount = 0;
  private stage: StageDef = STAGES[0];
  private bossSpawned = false;

  /** 누적 스크롤 거리(px). 스폰 타임라인 기준값으로 쓰인다 */
  private scrollY = 0;
  private prevScrollY = 0;
  private paused = false;
  /** 개발 서버에서만 디버그 정보 표시 */
  private debug = process.env.NODE_ENV === "development";

  private phase: Phase = "playing";
  private phaseTimer = 0;
  private bannerTimer = 0;
  score = 0;
  lives = 0;
  private nextExtend = EXTEND_FIRST;
  private hiScore = 0;
  /** 이번 판에서 하이스코어 갱신 알림을 보냈는지 */
  private hiNotified = false;
  private shakeTime = 0;
  private shakeMag = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private options: GameOptions,
  ) {
    canvas.width = GAME_WIDTH;
    canvas.height = GAME_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context를 만들 수 없습니다");
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
    this.scroller = new Scroller(this.stage.theme);
    this.audio = new AudioEngine(options);

    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: (alpha) => this.render(alpha),
    });
    this.newGame();
  }

  start() {
    this.input.attach();
    this.audio.attach();
    this.loop.start();
  }

  destroy() {
    this.loop.stop();
    this.input.detach();
    this.audio.destroy();
    this.events.clear();
  }

  get isPaused() {
    return this.paused;
  }

  setPaused(paused: boolean) {
    if (this.phase === "gameover" && paused) return;
    if (this.paused === paused) return;
    this.paused = paused;
    // 다이얼로그를 닫은 키(Esc 등)가 그대로 게임에 들어가지 않도록
    this.input.reset();
    this.audio.setPaused(paused);
    this.events.emit("pause", { paused });
  }

  /** 다음 판부터 적용할 옵션 (난이도는 newGame 때 반영) */
  setOptions(options: Partial<GameOptions>) {
    this.options = { ...this.options, ...options };
    this.audio.setSettings(this.options);
  }

  /** 도달 스테이지 표기 "1" / "1-2" */
  get stageLabel() {
    return `${this.stageIndex + 1}${this.loopCount ? `-${this.loopCount + 1}` : ""}`;
  }

  newGame() {
    this.paused = false;
    this.input.reset();
    this.score = 0;
    this.hiScore = this.options.hiScore;
    this.hiNotified = false;
    this.lives = DIFFICULTIES[this.options.difficulty].lives;
    this.nextExtend = EXTEND_FIRST;
    this.loopCount = 0;
    this.player.reset(false);
    this.loadStage(0);
  }

  /** 스테이지를 처음부터(또는 from 지점부터) 시작 */
  private loadStage(index: number, from = 0) {
    this.stageIndex = index;
    this.stage = STAGES[index];
    this.scroller.setTheme(this.stage.theme);
    this.spawner.load(this.stage, from);
    this.resetField(from);
    this.phase = "playing";
    this.bannerTimer = BANNER_TIME;
    this.audio.startBgm(index);
  }

  /** 필드 위 오브젝트를 모두 지우고 from 지점으로 스크롤을 맞춘다 */
  private resetField(from: number) {
    this.scrollY = this.prevScrollY = from;
    this.bomb.active = false;
    this.boss.active = false;
    this.bossSpawned = false;
    for (const p of [this.shots, this.airEnemies, this.groundEnemies, this.enemyBullets, this.explosions]) {
      p.clear();
    }
  }

  /** 현재 위치 이전의 가장 가까운 체크포인트 */
  private currentCheckpoint() {
    let cp = 0;
    for (const c of this.stage.checkpoints) if (c <= this.scrollY) cp = c;
    return cp;
  }

  // ── World (적이 사용) ──────────────────────────────
  get playerX() {
    return this.player.x;
  }
  get playerY() {
    return this.player.y;
  }
  get playerAlive() {
    return this.player.alive;
  }
  get scrollSpeed() {
    return this.boss.scrollOverride ?? SCROLL_SPEED;
  }
  get groundMinX() {
    return this.scroller.landMinX;
  }

  fireAimed(x: number, y: number, speed = ENEMY_BULLET_SPEED, spread = 0) {
    const a = Math.atan2(this.player.y - y, this.player.x - x) + spread;
    this.fireAngle(x, y, a, speed);
  }

  fireAngle(x: number, y: number, angle: number, speed = ENEMY_BULLET_SPEED) {
    // 스테이지 클리어 중엔 사격 중지
    if (this.phase === "stageclear") return;
    const s =
      speed *
      DIFFICULTIES[this.options.difficulty].bulletSpeed *
      (1 + this.loopCount * LOOP_BULLET_SPEEDUP);
    this.enemyBullets.spawn()?.fire(x, y, Math.cos(angle) * s, Math.sin(angle) * s);
  }

  // ── SpawnTarget (스포너가 사용) ────────────────────
  spawnAir(kind: AirKind, x: number, y: number) {
    this.airEnemies.spawn()?.init(kind, x, y);
  }

  spawnGround(kind: GroundKind, x: number, y: number, vx = 0) {
    this.groundEnemies.spawn()?.init(kind, x, y, vx);
  }

  spawnBoss() {
    this.boss.spawn(this.stage.boss);
    this.bossSpawned = true;
  }

  // ── PlayerActions (플레이어가 사용) ────────────────
  fireShot(x: number, y: number, vx: number, vy: number) {
    this.shots.spawn()?.fire(x, y, vx, vy);
    this.audio.play("shot");
  }

  dropBomb(fromX: number, fromY: number, targetX: number, targetY: number) {
    if (this.bomb.active) return false;
    this.bomb.drop(fromX, fromY, targetX, targetY);
    this.audio.play("bomb");
    return true;
  }

  // ── 루프 ──────────────────────────────────────────
  private update(dt: number) {
    this.input.poll();

    if (this.phase === "gameover") {
      // 재시작은 UI(게임오버 패널)에서
      this.phaseTimer += dt;
      this.updateWorld(dt);
      this.input.endTick();
      return;
    }

    // 일시정지 진입만 키로 처리. 해제는 UI 다이얼로그가 setPaused(false)로 한다
    if (!this.paused && this.input.wasPressed("pause")) this.setPaused(true);
    if (!this.paused) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      this.player.update(dt, this.input, this);
      this.updateWorld(dt);
      this.handleCollisions();
      this.updatePhase(dt);
    }

    this.input.endTick();
  }

  private updatePhase(dt: number) {
    switch (this.phase) {
      case "playing":
        // 보스 격파, 또는 제한 시간 초과로 보스가 화면 밖으로 지나감 → 클리어
        if (this.bossSpawned && (this.boss.defeated || !this.boss.active)) {
          this.phase = "stageclear";
          this.phaseTimer = STAGE_CLEAR_TIME;
          this.enemyBullets.clear();
          this.audio.stopBgm();
          this.audio.play("clear");
          this.events.emit("stageclear", {
            stage: this.stageLabel,
            bossDestroyed: this.boss.defeated,
          });
        }
        break;

      case "dying":
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          if (this.lives > 0) {
            // 체크포인트에서 재개 (PRD 3.4)
            const cp = this.currentCheckpoint();
            this.spawner.resetTo(cp);
            this.resetField(cp);
            this.player.reset(true);
            this.phase = "playing";
            this.bannerTimer = BANNER_TIME * 0.6;
          } else {
            this.phase = "gameover";
            this.phaseTimer = 0;
            this.audio.stopBgm();
            this.audio.play("gameover");
            this.events.emit("gameover", { score: this.score, stage: this.stageLabel });
          }
        }
        break;

      case "stageclear":
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          let next = this.stageIndex + 1;
          if (next >= STAGES.length) {
            next = 0;
            this.loopCount++;
          }
          this.loadStage(next);
        }
        break;
    }
  }

  private updateWorld(dt: number) {
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    const speed = this.scrollSpeed;
    this.prevScrollY = this.scrollY;
    this.scrollY += speed * dt;
    if (this.phase === "playing" || this.phase === "dying") {
      this.spawner.update(dt, this.scrollY, this);
    }

    this.shots.forEachActive((b) => b.update(dt));
    this.airEnemies.forEachActive((e) => e.update(dt, this));
    this.groundEnemies.forEachActive((e) => e.update(dt, this));
    this.boss.update(dt, this, (x, y, s) => this.explode(x, y, s, true));
    this.enemyBullets.forEachActive((b) => b.update(dt));
    this.explosions.forEachActive((e) => e.update(dt, speed));
    if (this.bomb.update(dt, speed)) this.onBombLand(this.bomb.tx, this.bomb.ty);
  }

  private onBombLand(x: number, y: number) {
    this.explode(x, y, BOMB_BLAST_RADIUS, true);
    this.audio.play("boom");
    this.shake(1.5, 0.12);
    this.groundEnemies.forEachActive((g) => {
      if (g.alive && circleHit(x, y, BOMB_BLAST_RADIUS, g.x, g.y, g.radius)) {
        g.destroy();
        this.addScore(g.score);
        if (g.kind === "secret") {
          this.audio.play("bonus");
        } else {
          this.explode(g.x, g.y, 22, true);
        }
      }
    });
    const hpBefore = this.boss.coreHp;
    const wasDefeated = this.boss.defeated;
    const bossScore = this.boss.bombAt(x, y, BOMB_BLAST_RADIUS, (ex, ey, s) =>
      this.explode(ex, ey, s, true),
    );
    if (bossScore > 0) this.addScore(bossScore);
    if (!wasDefeated && this.boss.defeated) {
      this.audio.play("bigBoom");
      this.shake(7, 1.4);
    } else if (this.boss.coreHp < hpBefore) {
      this.audio.play("hit");
      this.shake(3, 0.2);
    }
  }

  private shake(mag: number, time: number) {
    this.shakeMag = Math.max(this.shakeTime > 0 ? this.shakeMag : 0, mag);
    this.shakeTime = Math.max(this.shakeTime, time);
  }

  private handleCollisions() {
    // 샷 → 공중 적
    this.shots.forEachActive((b) => {
      for (const e of this.airEnemies.items) {
        if (!e.active || !circleHit(b.x, b.y, SHOT_RADIUS, e.x, e.y, e.radius)) continue;
        b.active = false;
        if (e.hit()) {
          e.active = false;
          this.audio.play("pop");
          this.addScore(e.score);
          this.explode(e.x, e.y, e.radius * 1.6, false);
        }
        break;
      }
    });

    // 공중 적·적 탄 → 플레이어
    const p = this.player;
    if (this.phase !== "playing" || !p.alive || p.invincible > 0) return;
    let hit = false;
    this.airEnemies.forEachActive((e) => {
      if (!hit && circleHit(p.x, p.y, p.hitRadius, e.x, e.y, e.radius)) {
        hit = true;
        e.active = false;
        this.explode(e.x, e.y, e.radius * 1.6, false);
      }
    });
    this.enemyBullets.forEachActive((b) => {
      if (!hit && circleHit(p.x, p.y, p.hitRadius, b.x, b.y, b.radius)) {
        hit = true;
        b.active = false;
      }
    });
    if (hit) this.killPlayer();
  }

  private killPlayer() {
    this.player.alive = false;
    this.explode(this.player.x, this.player.y, 36, false);
    this.lives--;
    this.audio.play("death");
    this.shake(6, 0.5);
    this.phase = "dying";
    this.phaseTimer = RESPAWN_DELAY;
  }

  private addScore(n: number) {
    this.score += n;
    while (this.score >= this.nextExtend) {
      this.lives++;
      // 20,000 → 80,000 → 140,000 …
      this.nextExtend += EXTEND_EVERY;
      this.events.emit("extend", { lives: this.lives });
      this.audio.play("extend");
    }
    if (this.score > this.hiScore) {
      // 기존 기록이 있을 때만 갱신 알림 (첫 판에는 알리지 않음)
      if (!this.hiNotified && this.options.hiScore > 0) {
        this.hiNotified = true;
        this.events.emit("highscore", { score: this.score });
      }
      this.hiScore = this.score;
    }
  }

  private explode(x: number, y: number, size: number, ground: boolean) {
    this.explosions.spawn()?.start(x, y, size, ground);
  }

  /** 조준기 아래 폭격 가능한 목표가 있는지 */
  private reticleLocked() {
    const rx = this.player.reticleX;
    const ry = this.player.reticleY;
    return (
      this.boss.targetAt(rx, ry, BOMB_BLAST_RADIUS) ||
      this.groundEnemies.items.some(
        (g) =>
          g.active &&
          g.alive &&
          g.kind !== "secret" &&
          circleHit(rx, ry, BOMB_BLAST_RADIUS, g.x, g.y, g.radius),
      )
    );
  }

  private render(alpha: number) {
    // 일시정지 중엔 보간 없이 현재 위치 그대로
    const a = this.paused ? 1 : alpha;
    const { ctx } = this;

    // 화면 흔들림 (설정에서 끌 수 있음). HUD는 흔들지 않는다
    ctx.save();
    if (this.options.shake && this.shakeTime > 0 && !this.paused) {
      const m = this.shakeMag * Math.min(1, this.shakeTime * 4);
      ctx.translate(Math.round((Math.random() - 0.5) * 2 * m), Math.round((Math.random() - 0.5) * 2 * m));
    }

    this.scroller.render(ctx, this.prevScrollY + (this.scrollY - this.prevScrollY) * a);

    // 지상 레이어
    this.boss.render(ctx, a);
    this.groundEnemies.forEachActive((g) => g.render(ctx, a));
    this.explosions.forEachActive((e) => {
      if (e.ground) e.render(ctx);
    });
    this.player.renderReticle(ctx, a, this.reticleLocked());
    this.bomb.render(ctx);

    // 공중 레이어
    this.shots.forEachActive((b) => b.render(ctx, a));
    this.airEnemies.forEachActive((e) => e.render(ctx, a));
    this.player.render(ctx, a);
    this.explosions.forEachActive((e) => {
      if (!e.ground) e.render(ctx);
    });
    this.enemyBullets.forEachActive((b) => b.render(ctx, a));
    ctx.restore();

    this.renderHud();
  }

  private renderHud() {
    const { ctx } = this;
    ctx.textBaseline = "top";
    ctx.textAlign = "start";
    ctx.fillStyle = "#e5e7eb";
    ctx.font = "bold 16px monospace";
    ctx.fillText(`SCORE ${String(this.score).padStart(7, "0")}`, 8, 8);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`HI ${String(this.hiScore).padStart(7, "0")}`, GAME_WIDTH / 2 + 60, 8);
    ctx.fillStyle = "#e5e7eb";
    ctx.textAlign = "end";
    ctx.fillText(`♥ ${Math.max(0, this.lives)}`, GAME_WIDTH - 8, 8);
    ctx.font = "12px monospace";
    ctx.fillText(`STAGE ${this.stageLabel}`, GAME_WIDTH - 8, 28);
    ctx.textAlign = "start";

    if (this.debug) {
      ctx.font = "11px monospace";
      ctx.fillStyle = "rgba(229,231,235,0.6)";
      ctx.fillText(
        `D ${Math.floor(this.scrollY)} CP ${this.currentCheckpoint()} AIR ${this.airEnemies.activeCount} GND ${this.groundEnemies.activeCount} EB ${this.enemyBullets.activeCount}`,
        8,
        28,
      );
    }

    // 보스 제한 시간 바
    if (this.boss.active && this.boss.state === "fight") {
      const w = 200;
      const x = (GAME_WIDTH - w) / 2;
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(x, 48, w, 6);
      ctx.fillStyle = "#f87171";
      ctx.fillRect(x, 48, w * Math.max(0, this.boss.timeLeft / BOSS_TIME_LIMIT), 6);
    }

    const center = (text: string, y: number, size = 20) => {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `bold ${size}px monospace`;
      ctx.fillStyle = "#e5e7eb";
      ctx.fillText(text, GAME_WIDTH / 2, y);
      ctx.textAlign = "start";
      ctx.textBaseline = "top";
    };

    if (this.bannerTimer > 0 && this.phase === "playing") {
      center(`STAGE ${this.stageIndex + 1}`, GAME_HEIGHT / 2 - 40, 26);
      center(this.stage.name, GAME_HEIGHT / 2 - 10, 14);
    }

    if (this.phase === "stageclear") {
      center("STAGE CLEAR", GAME_HEIGHT / 2 - 20, 26);
      if (this.boss.defeated) center("FORTRESS DESTROYED", GAME_HEIGHT / 2 + 12, 14);
    } else if (this.phase === "gameover") {
      // 문구는 React 게임오버 패널이 표시
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }
  }
}
