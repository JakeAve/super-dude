// The friends: a llama to spring off, a condor to ride and a schnauzer. All face right and,
// being in play, have the dark line that the scenery does not.
import { buf, INK, outline, put, rect, rows, type Palette, type Sprite } from "./pixels.ts";
import { CONDOR_W } from "../tuning.ts";
import { COLORS, LLAMA as LLAMA_ART } from "./scenery.ts";

/** Where in its picture a llama's box starts, and where the top of its back is. */
export const LLAMA_LEFT = 1;
export const LLAMA_TOP = 13;
const llama = rows(LLAMA_ART, COLORS);
const room = buf(llama.w + 2, llama.h + 1);
put(room, llama, 1, 1);
export const LLAMA = outline(room);

/** The top of a condor's back in its picture, above which only a raised wing reaches. */
export const CONDOR_TOP = 15;
const BLACK = "#322c46";
const SHEEN = "#524a6e";
const WHITE = "#fff3e0";
const SKIN = "#d9736a";
const BEAK = "#ffcf3f";

/** A broad wing seen from the side, `way` being -1 for up and 1 for down, fingered at its tip. */
function wing(s: Sprite, from: number, way: -1 | 1, length: number) {
  for (let i = 0; i < length; i++) {
    const y = from + way * i;
    const x = Math.round(12 - i * 0.6);
    const w = Math.round(20 - i * 0.8);
    if (i >= length - 3) for (let at = x; at < x + w; at += 3) rect(s, at, y, 2, 1, BLACK);
    else rect(s, x, y, w, 1, BLACK);
    if (i > 2 && i < length - 5) rect(s, x + 3, y, w - 7, 1, WHITE);
  }
}

function condor(way: -1 | 1): Sprite {
  const s = buf(CONDOR_W, CONDOR_TOP + 15);
  if (way < 0) wing(s, CONDOR_TOP - 1, -1, 14);
  // A flat broad back to stand on, a fanned tail, then the white ruff and the bare head past it.
  rect(s, 7, CONDOR_TOP, 31, 2, SHEEN);
  rect(s, 7, CONDOR_TOP + 2, 31, 3, BLACK);
  rect(s, 2, CONDOR_TOP + 1, 5, 4, BLACK);
  rect(s, 1, CONDOR_TOP + 3, 3, 3, BLACK);
  rect(s, 36, CONDOR_TOP - 1, 4, 5, WHITE);
  rect(s, 39, CONDOR_TOP - 4, 5, 5, SKIN);
  rect(s, 40, CONDOR_TOP - 5, 2, 1, SKIN);
  rect(s, 44, CONDOR_TOP - 3, 3, 2, BEAK);
  rect(s, 46, CONDOR_TOP - 1, 1, 1, BEAK);
  rect(s, 41, CONDOR_TOP - 3, 1, 1, INK);
  if (way > 0) wing(s, CONDOR_TOP + 2, 1, 12);
  else rect(s, 20, CONDOR_TOP + 5, 3, 2, BEAK);
  return outline(s);
}
/** Wings up, then down. */
export const CONDOR = [condor(-1), condor(1)];

export const DOG_W = 20;
export const DOG_H = 16;
const DOG_COLORS: Palette = {
  g: "#8d8c9e",
  G: "#6b6880",
  w: "#e9e6ee",
  e: "#24142c",
  r: "#cf3a30",
};
// A schnauzer's square head: pricked ears, bushy pale brows and a long beard.
const DOG_BODY = `
............G.......
...........GGG......
...........ggGg.....
..........gwwwgg....
..........ggeggggg..
g.........gggggggee.
gg........gggwwwwww.
.gg........rrwwwwww.
.ggggggggggggrwwwww.
.Ggggggggggggg.wwww.
..Gggggggggggg......
`;
const DOG_LEGS = [
  `
..ww....w...ww......
..ww.........ww.....
..ww.........ww.....
`,
  `
....ww.....ww.......
.....ww...ww........
.....ww...ww........
`,
];
const DOG_SIT = `
............G.......
...........GGG......
...........ggGg.....
..........gwwwgg....
..........ggeggggg..
..........gggggggee.
..........gggwwwwww.
.........ggrrwwwwww.
.......ggggggrwwwww.
.....ggggggggg.wwww.
....gggggggg.ww.....
..gGGGgggggg.ww.....
g.GGGGGGgggg.ww.....
.gwwwwwww....www....
`;
function dog(art: Sprite): Sprite {
  const s = buf(DOG_W, DOG_H);
  put(s, art, 0, DOG_H - art.h);
  return outline(s);
}
export const DOG = {
  run: DOG_LEGS.map((legs) => dog(rows(DOG_BODY + legs, DOG_COLORS))),
  sit: [dog(rows(DOG_SIT, DOG_COLORS))],
};
