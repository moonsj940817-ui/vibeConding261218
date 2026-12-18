/** 타입 안전한 이벤트 에미터. 엔진 → UI 알림용 (PRD 6.2) */
export class Emitter<Events extends Record<string, unknown>> {
  private handlers: { [K in keyof Events]?: Set<(payload: Events[K]) => void> } = {};

  on<K extends keyof Events>(type: K, fn: (payload: Events[K]) => void) {
    (this.handlers[type] ??= new Set()).add(fn);
    return () => this.off(type, fn);
  }

  off<K extends keyof Events>(type: K, fn: (payload: Events[K]) => void) {
    this.handlers[type]?.delete(fn);
  }

  emit<K extends keyof Events>(type: K, payload: Events[K]) {
    this.handlers[type]?.forEach((fn) => fn(payload));
  }

  clear() {
    this.handlers = {};
  }
}
