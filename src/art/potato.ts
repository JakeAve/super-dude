// The grumpy potato: an Andean papa, lumpy and low, with sprouts and short legs. It faces right.
import { buf, outline, put, rows, type Palette, type Sprite } from "./pixels.ts";

/** A frame is bigger than the potato's box, which starts here in it. Its feet are on the last row. */
export const POTATO_LEFT = 2;
export const POTATO_TOP = 4;

const COLORS: Palette = {
  o: "#cf9a55",
  O: "#a06c3a",
  l: "#eabf7c",
  d: "#8a5628",
  w: "#fff3d6",
  e: "#24142c",
  g: "#7cc04e",
  f: "#8a5230",
};
const BODY = `
..........g.g...
..........gg....
....lllo..ooo...
..lllooooooooo..
.lloodooooooooo.
.looeeoooooeeoo.
.oooweeoooeewoo.
loodoweoooewooO.
looooooooooooOO.
oooooeeeeeodoOO.
oodooeoooeooOO..
.OooooooooooO...
..OOoodoOOOO....
`;
const STEPS = [
  `
...ff......ff...
...ff......ff...
..fff.....fff...
`,
  `
....ff....ff....
.....ff..ff.....
.....ffffff.....
`,
];
const FLAT = `
...........g.g..
............g...
...lllooooooo...
.lleooeooeooeoo.
looleeooooeeoooO
loodooeeeeooodOO
OOoooeooooeoOOO.
.fffOOOOOOOOfff.
`;
const SIZE = [18, 18] as const;
function potato(body: string, legs?: string): Sprite {
  const s = buf(...SIZE);
  const shape = rows(body, COLORS);
  if (legs) put(s, rows(legs, COLORS), 1, 15);
  put(s, shape, 1, (legs ? 16 : 18) - shape.h);
  return outline(s);
}
export const POTATO = { walk: STEPS.map((legs) => potato(BODY, legs)), squashed: [potato(FLAT)] };
