import { GAME_HEIGHT, GAME_WIDTH, TILE_SIZE } from "../config";
import type { StageTheme } from "../stages/types";

/** 타일 좌표로 0~1 난수를 만든다 (같은 타일은 항상 같은 값) */
function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * 배경 타일맵 스크롤 (PRD 6.1).
 * 화면 y = GAME_HEIGHT - (월드 거리 - scrollY). 아래에서 위로 전진하는 느낌.
 */
export class Scroller {
  constructor(private theme: StageTheme) {}

  setTheme(theme: StageTheme) {
    this.theme = theme;
  }

  /** worldRow 줄의 해안선 x. 바다가 없으면 0 */
  coastAt(worldRow: number) {
    const w = this.theme.water;
    if (!w) return 0;
    return w.coast + Math.sin(worldRow * 0.21) * w.amp + Math.sin(worldRow * 0.067) * w.amp * 0.6;
  }

  /** 지상 오브젝트가 다닐 수 있는 가장 왼쪽 x */
  get landMinX() {
    const w = this.theme.water;
    return w ? w.coast + w.amp * 1.6 + 30 : 24;
  }

  render(ctx: CanvasRenderingContext2D, scrollY: number) {
    const { base, alt, deco, decoDensity, water } = this.theme;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const offset = scrollY % TILE_SIZE;
    const firstRow = Math.floor(scrollY / TILE_SIZE);
    const rows = Math.ceil(GAME_HEIGHT / TILE_SIZE) + 1;
    const cols = GAME_WIDTH / TILE_SIZE;

    for (let r = 0; r < rows; r++) {
      const worldRow = firstRow + r;
      const sy = Math.round(GAME_HEIGHT - (r + 1) * TILE_SIZE + offset);
      const coast = this.coastAt(worldRow);

      if (water) {
        // 바다 + 모래사장 + 물결
        ctx.fillStyle = water.color;
        ctx.fillRect(0, sy, Math.round(coast), TILE_SIZE);
        ctx.fillStyle = water.sand;
        ctx.fillRect(Math.round(coast), sy, 6, TILE_SIZE);
        ctx.fillStyle = water.wave;
        for (let c = 0; c * TILE_SIZE < coast - 16; c++) {
          const h = hash(c + 100, worldRow);
          if (h < 0.35) ctx.fillRect(c * TILE_SIZE + Math.floor(h * 40) % 20, sy + 10 + Math.floor(h * 900) % 12, 10, 2);
        }
      }

      for (let c = 0; c < cols; c++) {
        const sx = c * TILE_SIZE;
        if (water && sx < coast + 6) continue;
        if ((worldRow + c) % 2 === 0) {
          ctx.fillStyle = alt;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        }
        const h = hash(c, worldRow);
        if (h < decoDensity) {
          // 장식: 겹친 원 덩어리 (숲이면 나무, 사막이면 바위)
          ctx.fillStyle = deco;
          const cx = sx + 8 + Math.floor(h * 1000) % 16;
          const cy = sy + 8 + Math.floor(h * 7000) % 16;
          ctx.beginPath();
          ctx.arc(cx, cy, 7, 0, Math.PI * 2);
          ctx.arc(cx + 6, cy + 3, 5, 0, Math.PI * 2);
          ctx.arc(cx - 5, cy + 4, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}
