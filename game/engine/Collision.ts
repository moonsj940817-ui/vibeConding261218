/** 원 대 원 충돌 */
export function circleHit(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy <= r * r;
}

/** 보간된 좌표 */
export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
