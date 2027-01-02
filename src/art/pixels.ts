// Helpers for drawing sprites in code. Adapted from Sprite Adventures (sprites/lib.ts).
// The art files import each other with `.ts`, because Node runs them directly to make the icons.

/** One color for each pixel, as `#rrggbb`. Null is clear. */
export type Sprite = { w: number; h: number; p: (string | null)[] };
export type Palette = Record<string, string>;

export const INK = "#24142c";

export const buf = (w: number, h: number): Sprite => ({ w, h, p: Array(w * h).fill(null) });
export const get = (s: Sprite, x: number, y: number) =>
  x < 0 || y < 0 || x >= s.w || y >= s.h ? null : s.p[y * s.w + x];
export function set(s: Sprite, x: number, y: number, c: string | null) {
  if (c && x >= 0 && y >= 0 && x < s.w && y < s.h) s.p[y * s.w + x] = c;
}
export function rect(s: Sprite, x: number, y: number, w: number, h: number, c: string) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(s, i, j, c);
}
/** Copies `from` onto `s` with its top left corner at x, y. */
export function put(s: Sprite, from: Sprite, x: number, y: number) {
  from.p.forEach((c, i) => set(s, x + (i % from.w), y + Math.floor(i / from.w), c));
}
export const flip = (s: Sprite): Sprite => ({
  ...s,
  p: s.p.map((_, i) => s.p[i - (i % s.w) + s.w - 1 - (i % s.w)]),
});

/** One letter for each pixel, rows apart by spaces or new lines. A dot is clear. */
export function rows(text: string, colors: Palette): Sprite {
  const lines = text.trim().split(/\s+/);
  const s = buf(lines[0].length, lines.length);
  lines.forEach((line, y) => {
    if (line.length !== s.w) throw new Error(`Row ${y} (${line}) is not ${s.w} wide.`);
    line.split("").forEach((letter, x) => {
      if (letter === ".") return;
      if (!colors[letter]) throw new Error(`No color for ${letter} in row ${y}.`);
      set(s, x, y, colors[letter]);
    });
  });
  return s;
}

/** A dark line around the shape. Anything in play has one, and nothing behind it does. */
export function outline(s: Sprite, c = INK): Sprite {
  const out = buf(s.w, s.h);
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const near = get(s, x - 1, y) ?? get(s, x + 1, y) ?? get(s, x, y - 1) ?? get(s, x, y + 1);
      set(out, x, y, get(s, x, y) ?? (near && c));
    }
  return out;
}

const rgb = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number) {
  const to = rgb(b);
  const part = (v: number, i: number) => Math.round(v + (to[i] - v) * t);
  return `#${rgb(a)
    .map((v, i) => part(v, i).toString(16).padStart(2, "0"))
    .join("")}`;
}
export const tint = (s: Sprite, c: string, t: number): Sprite => ({
  ...s,
  p: s.p.map((old) => old && mix(old, c, t)),
});

/** Looks random, and is the same every time. From 0 up to 1. */
export function noise(x: number, y = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

const canvases = new WeakMap<Sprite, HTMLCanvasElement>();
/** The sprite as a canvas, made the first time it is asked for. */
export function canvasOf(s: Sprite) {
  const made = canvases.get(s);
  if (made) return made;
  const canvas = document.createElement("canvas");
  canvas.width = s.w;
  canvas.height = s.h;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(s.w, s.h);
  const bytes = new Map<string, number[]>();
  s.p.forEach((c, i) => {
    if (!c) return;
    let color = bytes.get(c);
    if (!color) bytes.set(c, (color = [...rgb(c), 255]));
    image.data.set(color, i * 4);
  });
  ctx.putImageData(image, 0, 0);
  canvases.set(s, canvas);
  return canvas;
}
export const blit = (ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number) =>
  ctx.drawImage(canvasOf(s), x, y);
