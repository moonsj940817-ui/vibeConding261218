import { TICK_MS } from "../config";

export interface LoopCallbacks {
  /** 고정 간격(초)으로 호출되는 로직 업데이트 */
  update(dt: number): void;
  /** 매 프레임 호출. alpha는 다음 틱까지의 보간 비율(0~1) */
  render(alpha: number): void;
}

/** requestAnimationFrame 기반 고정 타임스텝 루프 */
export class GameLoop {
  private rafId: number | null = null;
  private last = 0;
  private acc = 0;

  constructor(private readonly cb: LoopCallbacks) {}

  get running() {
    return this.rafId !== null;
  }

  start() {
    if (this.running) return;
    this.last = performance.now();
    this.acc = 0;
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  private frame = (now: number) => {
    // 탭 전환 등으로 생긴 긴 공백은 최대 250ms로 제한 (죽음의 나선 방지)
    this.acc += Math.min(now - this.last, 250);
    this.last = now;

    while (this.acc >= TICK_MS) {
      this.cb.update(TICK_MS / 1000);
      this.acc -= TICK_MS;
    }

    this.cb.render(this.acc / TICK_MS);
    this.rafId = requestAnimationFrame(this.frame);
  };
}
