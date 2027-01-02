// Draws the app icons and the link preview into public/ with the game's own art. Run it with `node scripts/icons.js`.
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { HERO } from "../src/art/hero.ts";
import { buf, mix, put, rect } from "../src/art/pixels.ts";
import { TITLE } from "../src/art/title.ts";

/** Sky, snowy peaks and a grassy hill. Each peak is where its middle and its top are. */
function land(w, h, ground, peaks) {
  const s = buf(w, h);
  for (let y = 0; y < h; y++) rect(s, 0, y, w, 1, mix("#3f8fd4", "#c4e4f2", y / h));
  for (const [at, top] of peaks)
    for (let y = top; y < h; y++)
      for (let x = at - (y - top); x <= at + (y - top); x++) {
        const snow = y < top + 5 + (x % 3);
        const lit = x < at;
        rect(s, x, y, 1, 1, snow ? (lit ? "#f5f8ff" : "#d3def3") : lit ? "#8fabd8" : "#7891c6");
      }
  rect(s, 0, ground, w, h - ground, "#6fb544");
  rect(s, 0, ground, w, 1, "#b9e66c");
  return s;
}

/** The hero on a hill under the peaks. Each icon shows the middle of it. */
function scene() {
  const s = land(36, 36, 29, [
    [7, 12],
    [29, 10],
  ]);
  put(s, HERO.stand[0], 7, 4);
  return s;
}

/** The picture shown with a shared link: the name of the game, and the hero twice as big. */
function card() {
  const s = land(240, 126, 105, [
    [24, 52],
    [112, 70],
    [206, 38],
  ]);
  put(s, TITLE, 20, 22);
  const hero = HERO.stand[0];
  const big = buf(hero.w * 2, hero.h * 2);
  hero.p.forEach((c, i) => {
    if (c) rect(big, (i % hero.w) * 2, Math.floor(i / hero.w) * 2, 2, 2, c);
  });
  // Feet on the grass.
  const feet = Math.floor(big.p.findLastIndex(Boolean) / big.w);
  put(s, big, 170, 108 - feet);
  return s;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}
/** The middle of the picture as a PNG `w` by `h`, each pixel drawn `scale` wide. */
function png(s, w, h, scale) {
  const left = (s.w * scale - w) >> 1;
  const over = (s.h * scale - h) >> 1;
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2], 8);
  const row = w * 3 + 1;
  const raw = Buffer.alloc(h * row);
  const at = (v) => Math.floor(v / scale);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      raw.writeUIntBE(
        Number.parseInt(s.p[at(y + over) * s.w + at(x + left)].slice(1), 16),
        y * row + 1 + x * 3,
        3,
      );
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const write = (name, ...of) =>
  writeFileSync(new URL(`../public/${name}.png`, import.meta.url), png(...of));

const picture = scene();
for (const [name, size, scale] of [
  ["favicon", 96, 3],
  ["apple-touch-icon", 180, 6],
  ["icon-192", 192, 6],
  // Smaller, because a phone may cut this one down to a circle.
  ["icon-512", 512, 15],
])
  write(name, picture, size, size, scale);
write("og", card(), 1200, 630, 5);
