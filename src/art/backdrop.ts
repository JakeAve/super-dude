// The sky, the snowy Andes, and the hills in front of them, which change along the level:
// a village, farmed terraces, a gorge, then a steep green peak with old walls on it.
import { buf, blit, mix, noise, rect, rows, type Sprite } from "./pixels.ts";

/** Parts of the level, in pixels from its left: where the terraces, the gorge and the ruins start. */
export type Parts = [number, number, number];
/** `lead` is how much of it is left of the screen when the camera is at 0. */
type Layer = { sprite: Sprite; speed: number; lead?: number };

const H = 192;
/** How far each layer moves for each pixel the camera does. */
const FAR = 0.08;
const MID = 0.2;
const NEAR = 0.4;
/** The camera starts left of the level, to keep the hero clear of the pad. */
const LEAD = 64;
/** A wave made of smaller ones. It repeats after `span`. */
const wave = (x: number, span: number, ...sizes: [times: number, size: number][]) =>
  sizes.reduce(
    (sum, [times, size]) => sum + Math.sin((x / span) * Math.PI * 2 * times + times) * size,
    0,
  );

/** One side of each peak is in the light, and the ridge between them zigzags down. */
function peaks(): Sprite {
  const w = 1024;
  const s = buf(w, H);
  const tops = [70, 205, 300, 450, 560, 690, 800, 940].map((at, i) => ({
    at,
    y: 42 + Math.round(noise(i, 3) * 34),
    slope: 0.75 + noise(i, 5) * 0.35,
  }));
  // The tallest are furthest back.
  for (const { at, y, slope } of tops.toSorted((a, b) => a.y - b.y))
    for (let i = -140; i < 140; i++) {
      const x = (at + i + w) % w;
      const top = Math.round(y + Math.abs(i) * slope + noise(x >> 2, 1) * 4 * Math.min(1, i * i));
      const snow = 90 + Math.round(wave(x, w, [64, 4], [41, 4]));
      for (let row = top; row < H; row++) {
        const ridge = Math.abs(((row - y) % 18) - 9) - 9 + (row - y) * 0.12;
        const lit = i < ridge;
        const rock = lit ? "#a5bce0" : "#8fa6d2";
        rect(s, x, row, 1, 1, row < snow ? (lit ? "#f5f8ff" : "#d3def3") : rock);
      }
    }
  return s;
}

const MIST = "#d3e5e4";
/** Lower down it fades away, so a hole never looks like ground. */
function misty(s: Sprite): Sprite {
  const thick = (i: number) => Math.max(0, Math.floor((Math.floor(i / s.w) - 116) / 12)) / 8;
  return { ...s, p: s.p.map((c, i) => c && mix(c, MIST, thick(i))) };
}

function hills(): Sprite {
  const w = 1024;
  const s = buf(w, H);
  for (let x = 0; x < w; x++) {
    const top = Math.round(108 + wave(x, w, [3, 10], [7, 6], [19, 2]));
    rect(s, x, top, 1, H - top, "#8db3b8");
    rect(s, x, top, 1, 2, "#a3c6c6");
  }
  return misty(s);
}

const HOUSE = rows(
  `
....oooooooooooo....
..oooooooooooooooo..
.oooooooooooooooooo.
OOOOOOOOOOOOOOOOOOOO
.aaaaaaaaaaaaaaaaaa.
.aaaaaaaaaaaaaaaaaa.
.aawwaaaabbaaaawwaa.
.aawwaaaabbaaaawwaa.
.aaaaaaaabbaaaaaaaa.
.aaaaaaaabbaaaaaaaa.
.aaaaaaaabbaaaaaaaa.
.aaaaaaaabbaaaaaaaa.
.aaaaaaaabbaaaaaaaa.
`,
  { o: "#c69a86", O: "#ae8478", a: "#d6c8b4", w: "#8fa3a8", b: "#8fa3a8" },
);

const GREEN = "#86b191";
const PALE = "#9cc3a0";
const DEEP = "#76a187";
const ROCK = "#b39c93";
const CRACK = "#a18a86";
const LEDGE = "#c9b5a6";
const RIVER = "#79b3c9";
const RIPPLE = "#a9d3de";
function near([terraces, gorge, ruins]: Parts, levelW: number): Sprite {
  // Where a part starts when it is in the middle of a phone's screen.
  const at = (x: number) => Math.round((x - 211) * NEAR + 211) + LEAD;
  const [t, g, r, end] = [at(terraces), at(gorge), at(ruins), at(levelW) + 300];
  const s = buf(end, H);
  const peak = r + 190;
  const top = (x: number) => {
    const roll = 140 + wave(x, 512, [2, 7], [5, 3]);
    if (x >= t && x < g) return 140 - Math.sin(((x - t) / (g - t)) * Math.PI) * 62;
    if (x >= g && x < r) {
      const middle = Math.min(x - g, r - x) / ((r - g) / 2);
      return middle < 0.3 ? 118 - middle * 60 : Math.min(H, 100 + (middle - 0.3) * 420);
    }
    if (x >= r) return Math.min(roll - 36, 54 + Math.abs(x - peak) ** 1.12 * 0.9);
    return roll;
  };
  for (let x = 0; x < end; x++) {
    const farmed = x >= t && x < g;
    const bump = noise(x >> 2, 4) * 3;
    // Terraces are cut level, so their edges step.
    const y = Math.round(farmed ? Math.ceil(top(x) / 9) * 9 : top(x) + bump);
    if (x < g || x >= r) {
      rect(s, x, y, 1, H - y, GREEN);
      if (farmed)
        for (let row = y; row < H; row += 9) {
          rect(s, x, row, 1, 2, PALE);
          rect(s, x, row + 6, 1, 3, DEEP);
        }
      else if (x >= r && x > peak) rect(s, x, y, 1, Math.min(40, H - y), DEEP);
      rect(s, x, y, 1, 2, PALE);
    }
    // The gorge's far side slopes down in front of the hills after it.
    const rock = x < r ? y : Math.round(118 + (x - r) * 1.6 + bump);
    if (x < g || rock >= H) continue;
    rect(s, x, rock, 1, H - rock, ROCK);
    for (let row = rock; row < H; row++)
      if ((row + Math.round(noise(x >> 3, 2) * 4)) % 11 < 2) rect(s, x, row, 1, 1, CRACK);
    rect(s, x, rock, 1, 2, LEDGE);
  }
  for (const x of [26, 96, 128, 210, 300, 334, 420, 500]) {
    if (x + HOUSE.w > t) continue;
    const y = Math.round(top(x + 10)) - 8;
    HOUSE.p.forEach(
      (c, i) => c && rect(s, x + (i % HOUSE.w), y + Math.floor(i / HOUSE.w), 1, 1, c),
    );
  }
  // Gabled walls without roofs, as the old towns have.
  for (const x of [r + 64, r + 90, r + 300, r + 330, r + 410]) {
    const y = Math.round(top(x + 8)) - 10;
    for (let i = 0; i < 18; i++) {
      const rise = Math.max(0, 7 - Math.abs(i - 8.5));
      rect(s, x + i, Math.round(y - rise), 1, Math.round(16 + rise), "#b4beb6");
    }
    rect(s, x + 7, y + 4, 4, 9, DEEP);
  }
  const out = misty(s);
  for (let x = g; x < r + 38; x++) {
    rect(out, x, 176, 1, H - 176, RIVER);
    for (const row of [177, 181, 186])
      if (noise(x >> 3, row) < 0.4) rect(out, x, row, 1, 1, RIPPLE);
  }
  return out;
}

const CLOUD = rows(
  `
..........wwwwww..............
.......wwwwwwwwwwww...........
......wwwwwwwwwwwwwww..www....
..wwwwwwwwwwwwwwwwwwwwwwwwww..
wwwwwwwwwwwwwwwwwwwwwwwwwwwwww
..WWWWWWWWWWWWWWWWWWWWWWWWWW..
`,
  { w: "#d5e7f5", W: "#bcd6ec" },
);

const MORNING = ["#5fa4dc", "#a8d3ee", "#e2eef0"];
const LATE = ["#5a8fd0", "#b3c8e6", "#ffe0b8"];
const BANDS = 26;

export function makeBackdrop(parts: Parts, levelW: number) {
  const layers: Layer[] = [
    { sprite: peaks(), speed: FAR },
    { sprite: hills(), speed: MID },
    { sprite: near(parts, levelW), speed: NEAR, lead: LEAD },
  ];
  /** `down` is where the top of the level is, and `time` is in seconds. */
  return (ctx: CanvasRenderingContext2D, camera: number, down: number, w: number, time: number) => {
    const late = Math.min(1, Math.max(0, camera / levelW));
    const [high, middle, low] = MORNING.map((c, i) => mix(c, LATE[i], late));
    const deep = down + 130;
    for (let i = 0; i < BANDS; i++) {
      const t = i / (BANDS - 1);
      ctx.fillStyle = t < 0.5 ? mix(high, middle, t * 2) : mix(middle, low, t * 2 - 1);
      const y = Math.floor((deep * i) / BANDS);
      ctx.fillRect(0, y, w, down + H - y);
    }
    for (let i = 0; i < 5; i++) {
      const x = i * 131 + noise(i) * 60 + time * (1.5 + noise(i, 2)) - camera * 0.05;
      const span = w + CLOUD.w;
      blit(
        ctx,
        CLOUD,
        Math.round(((x % span) + span) % span) - CLOUD.w,
        down + 8 + ((i * 23) % 44),
      );
    }
    for (const { sprite, speed, lead = 0 } of layers) {
      const moved = Math.round(camera * speed) + lead;
      for (let x = -(((moved % sprite.w) + sprite.w) % sprite.w); x < w; x += sprite.w)
        blit(ctx, sprite, x, down);
    }
  };
}
