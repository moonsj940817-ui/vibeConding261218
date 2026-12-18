import type { AirKind } from "../entities/AirEnemy";
import type { GroundKind } from "../entities/GroundEnemy";
import type { SpawnEvent, StageDef } from "../stages/types";

export interface SpawnTarget {
  spawnAir(kind: AirKind, x: number, y: number): void;
  spawnGround(kind: GroundKind, x: number, y: number, vx?: number): void;
  spawnBoss(): void;
}

/**
 * 스크롤 거리 기반 스폰 타임라인 (PRD 3.4, 6.1).
 * 스테이지의 events를 at 순서대로 실행한다.
 */
export class Spawner {
  private events: SpawnEvent[] = [];
  private index = 0;
  /** 편대 후속기 대기열 */
  private queue: { delay: number; run: () => void }[] = [];

  load(stage: StageDef, from = 0) {
    this.events = [...stage.events].sort((a, b) => a.at - b.at);
    this.resetTo(from);
  }

  /** from 지점부터 다시 시작 (체크포인트 재개) */
  resetTo(from: number) {
    this.queue = [];
    this.index = this.events.findIndex((e) => e.at >= from);
    if (this.index < 0) this.index = this.events.length;
  }

  update(dt: number, scrollY: number, target: SpawnTarget) {
    for (const q of this.queue) q.delay -= dt;
    const due = this.queue.filter((q) => q.delay <= 0);
    this.queue = this.queue.filter((q) => q.delay > 0);
    for (const q of due) q.run();

    while (this.index < this.events.length && this.events[this.index].at <= scrollY) {
      this.run(this.events[this.index++], target);
    }
  }

  private run(e: SpawnEvent, target: SpawnTarget) {
    switch (e.type) {
      case "air": {
        const count = e.count ?? 1;
        const interval = e.interval ?? 0.25;
        const dx = e.dx ?? 0;
        for (let i = 0; i < count; i++) {
          const x = e.x + dx * i;
          const spawn = () => target.spawnAir(e.kind, x, -24);
          if (i === 0) spawn();
          else this.queue.push({ delay: interval * i, run: spawn });
        }
        break;
      }
      case "ground":
        target.spawnGround(e.kind, e.x, -24, e.vx);
        break;
      case "boss":
        target.spawnBoss();
        break;
    }
  }
}
