// Things to look at along the way. None of it is solid, so it is paler than the ground and has no outline.
import { buf, mix, rect, rows, set, tint, type Palette, type Sprite } from "./pixels.ts";

const COLORS: Palette = {
  w: "#fff3e0",
  W: "#dcc7b0",
  b: "#8a5a3c",
  e: "#3a2430",
  k: "#e8447a",
  y: "#ffcf3f",
  t: "#17a398",
  r: "#cf3a30",
  g: "#5f9e4a",
  G: "#3f7d3f",
  l: "#9fcf63",
  o: "#c86b3c",
  O: "#9c4c30",
  c: "#d9ae52",
  C: "#a47c38",
};
const LLAMA = `
.................r..r...
.................ww.ww..
.................wwwwww.
.................wwwewww
.................wwwwwWb
.................rwwwWW.
.................kyww...
.................wwwW...
.................wwwW...
.................wwwW...
.................wwwW...
..www..yyyyyyy...wwwW...
.wwwwwwkkkkkkkwwwwwwW...
wwwwwwwtwtwtwtwwwwwwW...
ww.wwwwkkkkkkkwwwwwwW...
W..wwwwyyyyyyywwwwwWW...
...wwwwwwwwwwwwwwwwW....
...wWwwwwwwwwwwwwwWW....
....WWWWWWWWWWWWWWW.....
....wwW.wW....wwW.wW....
....wW..wW....wW..wW....
....wW..wW....wW..wW....
....wW..wW....wW..wW....
....bb..bb....bb..bb....
`;
const CACTUS = `
......k.......
.....yky......
.....lgG......
.....lgG......
..k..lgG..k...
.lgG.lgG.lgG..
.lgG.lgG.lgG..
.lgG.lgG.lgG..
.lggGlgGglgG..
..lggggggggG..
...GGlgGGGG...
.....lgG......
.....lgG......
.....lgG......
.....lgG......
.....lgG......
`;
/** Grass of the high plains. */
const ICHU = `
..c.....c...
..c..c..c..c
c..c.c.c..c.
.c.c.c.c.c..
.ccCcCcCcc..
..cCcCcCc...
...CCCCC....
`;
const POT = `
...OOOOO...
...ooooo...
....ooO....
...ooooO...
.oowwwwwOO.
.oewkwkweO.
.oowwwwwOO.
..oooooOO..
...ooooO...
....OOO....
`;
const SACK = `
..cccccc...
.cyyyyyycC.
.ccyyyycCC.
cckkkkkkkCC
ccttttttcCC
cccccccccCC
.cccccccCC.
`;
/** Cantuta, the flower of Peru. */
const CANTUTA = `
...g....g...
..ggG..ggG..
.gGrgGgGrgG.
.r.kGrgGk.r.
.k..gkGg..k.
.y.gGyGgG.y.
....GgGg....
.....GG.....
.....GG.....
`;
const MAIZE = `
....c......
...lcg.....
.l..g..l...
..l.gGl....
...lgyy....
.l..gyy.l..
..lygG.l...
...yyGl....
...lyG.....
....gG.....
....gG.....
`;

/** Little flags on a string between two poles. */
function bunting(): Sprite {
  const s = buf(112, 78);
  const flags = ["r", "w", "t", "y", "k"].map((letter) => COLORS[letter]);
  for (const x of [1, 109]) rect(s, x, 0, 2, 78, COLORS.b);
  for (let x = 3; x < 109; x++) {
    const sag = Math.round(3 + 9 * (1 - ((x - 55.5) / 53) ** 2));
    set(s, x, sag, COLORS.b);
    const at = (x - 3) % 8;
    if (at < 7 && x < 107)
      rect(s, x, sag + 1, 1, 7 - Math.abs(at - 3) * 2 + 1, flags[Math.floor((x - 3) / 8) % 5]);
  }
  return s;
}

const HAZE = "#a9c4cf";
const soft = (s: Sprite) => tint(s, HAZE, 0.22);
const thing = (text: string) => soft(rows(text, COLORS));
export const SCENERY = {
  llama: thing(LLAMA),
  cactus: thing(CACTUS),
  ichu: thing(ICHU),
  pot: thing(POT),
  sack: thing(SACK),
  cantuta: thing(CANTUTA),
  maize: thing(MAIZE),
  bunting: soft(bunting()),
};
/** Holds up an awning. */
export const POLE = mix(COLORS.b, HAZE, 0.22);

/** What stands where, by the level's column. Each stands on the ground there. */
export const PLACES: [what: keyof typeof SCENERY, col: number][] = [
  // Village
  ["cactus", 1],
  ["bunting", 7],
  ["llama", 17],
  ["pot", 22],
  ["sack", 24],
  ["sack", 29],
  ["pot", 30],
  ["cantuta", 34],
  ["pot", 40],
  ["cantuta", 48],
  ["cactus", 56],
  ["ichu", 60],
  ["llama", 67],
  // Terraces
  ["maize", 71],
  ["maize", 73],
  ["cantuta", 76],
  ["maize", 79],
  ["maize", 80],
  ["llama", 84],
  ["maize", 90],
  ["maize", 96],
  ["maize", 101],
  ["maize", 103],
  ["cantuta", 107],
  ["ichu", 114],
  ["maize", 119],
  ["maize", 122],
  ["cantuta", 126],
  ["maize", 129],
  ["ichu", 138],
  // Gorge
  ["cactus", 141],
  ["ichu", 145],
  ["ichu", 164],
  ["cactus", 166],
  ["ichu", 183],
  ["cantuta", 185],
  ["ichu", 193],
  ["llama", 196],
  // Ruins
  ["ichu", 201],
  ["pot", 211],
  ["ichu", 218],
  ["cactus", 222],
  ["ichu", 230],
  ["ichu", 244],
  ["llama", 254],
  ["cantuta", 263],
  ["ichu", 266],
  ["pot", 270],
  ["cantuta", 276],
  ["cantuta", 283],
];
