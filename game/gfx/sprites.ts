/**
 * 오리지널 픽셀아트 스프라이트 (PRD 7).
 * 문자 그림을 오프스크린 캔버스에 한 번 그려 두고 재사용한다. "."은 투명.
 */

interface SpriteDef {
  rows: string[];
  palette: Record<string, string>;
}

const DEFS = {
  player: {
    rows: [
      "......w......",
      ".....wbw.....",
      ".....wbw.....",
      "....gwwwg....",
      "....gwwwg....",
      "...ggwwwgg...",
      "..gwwwwwwwg..",
      ".gwwdwwwdwwg.",
      "gwwdd.w.ddwwg",
      "gwd...w...dwg",
      "gd...rwr...dg",
      "g.....r.....g",
    ],
    palette: { w: "#e5e7eb", g: "#9ca3af", b: "#38bdf8", d: "#4b5563", r: "#ef4444" },
  },
  scout: {
    rows: [
      "P.........P",
      "Pp.......pP",
      "Ppp.....ppP",
      ".pppp.pppp.",
      "..pppyppp..",
      "...ppppp...",
      "....ppp....",
      ".....p.....",
    ],
    palette: { p: "#a78bfa", P: "#6d28d9", y: "#fde047" },
  },
  sweeper: {
    rows: [
      "....ttttt....",
      "..ttTcccTtt..",
      ".tttTcccTttt.",
      "ttttttttttttt",
      ".tTtTtTtTtTt.",
      "..ttttttttt..",
      "....ttttt....",
    ],
    palette: { t: "#2dd4bf", T: "#0f766e", c: "#ccfbf1" },
  },
  hunter: {
    rows: [
      "R.........R",
      "RR.......RR",
      "RrR.....RrR",
      ".RrrrrrrrR.",
      "..rrrkrrr..",
      "..rrrkrrr..",
      "...rrkrr...",
      "...rrrrr...",
      "....rrr....",
      "....rRr....",
      ".....r.....",
    ],
    palette: { r: "#f43f5e", R: "#9f1239", k: "#fecdd3" },
  },
  spinner: {
    rows: [
      "......Y......",
      ".....yYy.....",
      ".....yYy.....",
      "....YYYYY....",
      "...YYoooYY...",
      ".yyYoooooYyy.",
      "YYYYoooooYYYY",
      ".yyYoooooYyy.",
      "...YYoooYY...",
      "....YYYYY....",
      ".....yYy.....",
      ".....yYy.....",
      "......Y......",
    ],
    palette: { y: "#facc15", Y: "#ca8a04", o: "#f97316" },
  },
} satisfies Record<string, SpriteDef>;

export type SpriteName = keyof typeof DEFS;

export interface Sprite {
  img: HTMLCanvasElement;
  /** 피격 시 하얗게 번쩍이는 버전 */
  white: HTMLCanvasElement;
  /** 지면 그림자 */
  shadow: HTMLCanvasElement;
  w: number;
  h: number;
}

const SCALE = 2;
const cache = new Map<SpriteName, Sprite>();

function paint(def: SpriteDef, color: (ch: string) => string | null) {
  const h = def.rows.length;
  const w = def.rows[0].length;
  const c = document.createElement("canvas");
  c.width = w * SCALE;
  c.height = h * SCALE;
  const ctx = c.getContext("2d")!;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = color(def.rows[y][x]);
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
    }
  }
  return c;
}

export function getSprite(name: SpriteName): Sprite {
  let s = cache.get(name);
  if (!s) {
    const def: SpriteDef = DEFS[name];
    const solid = (ch: string) => ch !== "." && ch !== " ";
    s = {
      img: paint(def, (ch) => (solid(ch) ? (def.palette[ch] ?? "#ff00ff") : null)),
      white: paint(def, (ch) => (solid(ch) ? "#ffffff" : null)),
      shadow: paint(def, (ch) => (solid(ch) ? "rgba(0,0,0,0.3)" : null)),
      w: def.rows[0].length * SCALE,
      h: def.rows.length * SCALE,
    };
    cache.set(name, s);
  }
  return s;
}

/** (x, y)를 중심으로 그린다. rotation은 라디안 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  x: number,
  y: number,
  rotation = 0,
  scaleX = 1,
) {
  if (rotation === 0 && scaleX === 1) {
    ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
    return;
  }
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (rotation) ctx.rotate(rotation);
  if (scaleX !== 1) ctx.scale(scaleX, 1);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();
}
