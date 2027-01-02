// Draws the app icons into public/ with the game's own art. Run it with `node scripts/icons.js`.
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { HERO } from "../src/art/hero.ts";
import { buf, mix, put, rect } from "../src/art/pixels.ts";

/** The hero on a hill under snowy peaks. Each icon shows the middle of it. */
function scene() {
  const size = 36;
  const s = buf(size, size);
  for (let y = 0; y < size; y++) rect(s, 0, y, size, 1, mix("#3f8fd4", "#c4e4f2", y / size));
  for (const [at, top] of [
    [7, 12],
    [29, 10],
  ])
    for (let y = top; y < size; y++)
      for (let x = at - (y - top); x <= at + (y - top); x++) {
        const snow = y < top + 5 + (x % 3);
        const lit = x < at;
        rect(s, x, y, 1, 1, snow ? (lit ? "#f5f8ff" : "#d3def3") : lit ? "#8fabd8" : "#7891c6");
      }
  rect(s, 0, 29, size, 7, "#6fb544");
  rect(s, 0, 29, size, 1, "#b9e66c");
  put(s, HERO.stand[0], 7, 4);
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
/** The middle of the picture as a PNG `size` wide, each pixel drawn `scale` wide. */
function png(s, size, scale) {
  const edge = (s.w * scale - size) >> 1;
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2], 8);
  const row = size * 3 + 1;
  const raw = Buffer.alloc(size * row);
  const at = (v) => Math.floor((v + edge) / scale);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      raw.writeUIntBE(
        Number.parseInt(s.p[at(y) * s.w + at(x)].slice(1), 16),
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

const picture = scene();
for (const [name, size, scale] of [
  ["favicon", 96, 3],
  ["apple-touch-icon", 180, 6],
  ["icon-192", 192, 6],
  // Smaller, because a phone may cut this one down to a circle.
  ["icon-512", 512, 15],
])
  writeFileSync(new URL(`../public/${name}.png`, import.meta.url), png(picture, size, scale));
