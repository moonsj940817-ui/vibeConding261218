/** 적이 게임 월드에 요청할 수 있는 기능 */
export interface World {
  readonly playerX: number;
  readonly playerY: number;
  readonly playerAlive: boolean;
  /** 현재 지면 스크롤 속도(px/초). 보스전에서 느려진다 */
  readonly scrollSpeed: number;
  /** 지상 적이 다닐 수 있는 가장 왼쪽 x (해안 스테이지에서 바다를 피함) */
  readonly groundMinX: number;
  /** (x, y)에서 플레이어를 향해 쏜다. spread는 라디안 오프셋 */
  fireAimed(x: number, y: number, speed?: number, spread?: number): void;
  /** (x, y)에서 angle 방향으로 쏜다 */
  fireAngle(x: number, y: number, angle: number, speed?: number): void;
}
