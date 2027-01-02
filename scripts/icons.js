// Draws the app icons into public/ with the game's own art. Run it with `node scripts/icons.js`.
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { HERO } from "../src/art/hero.ts";
import { buf, mix, put, rect } from "../src/art/pixels.ts";

/** The hero on a hill under snowy peaks. The middle 30 pixels are always in the picture. */
function scene() {
  const size = 32;
  const s = buf(size, size);
  for (let y = 0; y < size; y++) rect(s, 0, y, size, 1, mix("#3f8fd4", "#c4e4f2", y / size));
  for (const [at, top] of [
    [5, 10],
    [27, 8],
  ])
    for (let y = top; y < size; y++)
      for (let x = at - (y - top); x <= at + (y - top); x++) {
        const snow = y < top + 5 + (x % 3);
        const lit = x < at;
        rect(s, x, y, 1, 1, snow ? (lit ? "#f5f8ff" : "#d3def3") : lit ? "#8fabd8" : "#7891c6");
      }
  rect(s, 0, 27, size, 5, "#6fb544");
  rect(s, 0, 27, size, 1, "#b9e66c");
  put(s, HERO.stand[0], 5, 2);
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
/** The middle of the picture, each pixel a whole number of the icon's, as a PNG `size` wide. */
function png(s, size) {
  const scale = Math.floor(size / 30);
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
for (const [name, size] of Object.entries({
  favicon: 96,
  "apple-touch-icon": 180,
  "icon-192": 192,
  "icon-512": 512,
}))
  writeFileSync(new URL(`../public/${name}.png`, import.meta.url), png(picture, size));
