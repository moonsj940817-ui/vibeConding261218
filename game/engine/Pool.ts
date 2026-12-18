export interface Poolable {
  active: boolean;
}

/**
 * 고정 크기 오브젝트 풀 (PRD 6.2). 매 프레임 객체를 만들지 않아 GC 스파이크를 막는다.
 * 비활성 객체를 재사용하고, 가득 차면 spawn이 null을 돌려준다.
 */
export class Pool<T extends Poolable> {
  readonly items: T[];

  constructor(size: number, factory: () => T) {
    this.items = Array.from({ length: size }, factory);
  }

  spawn(): T | null {
    for (const it of this.items) {
      if (!it.active) {
        it.active = true;
        return it;
      }
    }
    return null;
  }

  forEachActive(fn: (it: T) => void) {
    for (const it of this.items) if (it.active) fn(it);
  }

  get activeCount() {
    let n = 0;
    for (const it of this.items) if (it.active) n++;
    return n;
  }

  clear() {
    for (const it of this.items) it.active = false;
  }
}
