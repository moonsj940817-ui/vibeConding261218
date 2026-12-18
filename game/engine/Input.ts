export type Action = "up" | "down" | "left" | "right" | "shot" | "bomb" | "pause";

const KEY_MAP: Record<string, Action> = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  KeyZ: "shot",
  KeyJ: "shot",
  KeyX: "bomb",
  KeyK: "bomb",
  Escape: "pause",
  KeyP: "pause",
};

/** 표준 게임패드 매핑 버튼 번호 */
const PAD_BUTTONS: [number, Action][] = [
  [0, "shot"], // A
  [1, "bomb"], // B
  [9, "pause"], // Start
  [12, "up"],
  [13, "down"],
  [14, "left"],
  [15, "right"],
];
const STICK_DEADZONE = 0.35;

function isEditable(t: EventTarget | null) {
  if (!(t instanceof HTMLElement)) return false;
  return t.isContentEditable || t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT";
}

/**
 * 키보드 + 게임패드 입력 (PRD 4).
 * 매 틱 시작에 poll(), 끝에 endTick()을 호출한다.
 */
export class Input {
  private keyHeld = new Set<Action>();
  /** 틱 사이에 눌렸다 떼어진 키도 놓치지 않기 위한 래치 */
  private keyLatch = new Set<Action>();
  private held = new Set<Action>();
  private prevHeld = new Set<Action>();
  private pressed = new Set<Action>();
  private stick = { x: 0, y: 0 };

  attach(target: Window = window) {
    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);
    target.addEventListener("blur", this.onBlur);
  }

  detach(target: Window = window) {
    target.removeEventListener("keydown", this.onKeyDown);
    target.removeEventListener("keyup", this.onKeyUp);
    target.removeEventListener("blur", this.onBlur);
  }

  /** 틱 시작 시 키보드·게임패드 상태를 합친다 */
  poll() {
    this.held = new Set(this.keyHeld);
    this.stick.x = 0;
    this.stick.y = 0;

    const pad = this.firstGamepad();
    if (pad) {
      for (const [i, a] of PAD_BUTTONS) {
        if (pad.buttons[i]?.pressed) this.held.add(a);
      }
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > STICK_DEADZONE) {
        this.stick.x = ax;
        this.stick.y = ay;
      }
    }

    for (const a of this.held) {
      if (!this.prevHeld.has(a)) this.pressed.add(a);
    }
    for (const a of this.keyLatch) this.pressed.add(a);
    for (const a of this.keyLatch) this.held.add(a);
    this.keyLatch.clear();
  }

  isHeld(a: Action) {
    return this.held.has(a);
  }

  /** 이번 틱에 새로 눌렸는지 */
  wasPressed(a: Action) {
    return this.pressed.has(a);
  }

  /** 이동 방향. 각 축 -1~1, 대각선은 길이 1로 정규화 */
  moveVector() {
    let x = this.stick.x;
    let y = this.stick.y;
    if (this.held.has("left")) x -= 1;
    if (this.held.has("right")) x += 1;
    if (this.held.has("up")) y -= 1;
    if (this.held.has("down")) y += 1;
    x = Math.max(-1, Math.min(1, x));
    y = Math.max(-1, Math.min(1, y));
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /** 매 틱 끝에 호출 */
  endTick() {
    this.prevHeld = this.held;
    this.pressed.clear();
  }

  private firstGamepad(): Gamepad | null {
    if (typeof navigator === "undefined" || !navigator.getGamepads) return null;
    for (const p of navigator.getGamepads()) if (p?.connected) return p;
    return null;
  }

  /** 모든 입력 상태를 비운다 (UI에서 게임으로 돌아올 때) */
  reset() {
    this.keyHeld.clear();
    this.keyLatch.clear();
    this.pressed.clear();
    this.held = new Set();
    this.prevHeld = new Set();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    // 이름 입력창 등에서 타이핑할 때는 게임 입력으로 받지 않는다
    if (isEditable(e.target)) return;
    const a = KEY_MAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (!e.repeat) this.keyLatch.add(a);
    this.keyHeld.add(a);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const a = KEY_MAP[e.code];
    if (a) this.keyHeld.delete(a);
  };

  private onBlur = () => {
    this.keyHeld.clear();
  };
}
