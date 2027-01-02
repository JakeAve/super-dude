// What the level is built of. Ground is a wall that repeats every two tiles, with a cap where its top shows.
import { buf, INK, mix, noise, outline, put, rect, rows, set, type Sprite } from "./pixels.ts";

const SPAN = 32;
type Stone = [x: number, y: number, w: number, h: number];
type Tones = { base: string; light: string; dark: string; joint: string };

/** Stones that wrap around the edges, each a little different, with a joint right of and below them. */
function masonry(stones: Stone[], { base, light, dark, joint }: Tones, vary = 0.5): Sprite {
  const s = buf(SPAN, SPAN);
  rect(s, 0, 0, SPAN, SPAN, joint);
  for (const [x, y, w, h] of stones) {
    const body = mix(base, dark, noise(x, y) * vary);
    for (let j = 0; j < h - 1; j++)
      for (let i = 0; i < w - 1; i++) {
        const corner = (i === 0 || i === w - 2) && (j === 0 || j === h - 2);
        const c = j === 0 ? light : j === h - 2 ? dark : body;
        if (!corner) set(s, (x + i) % SPAN, (y + j) % SPAN, c);
      }
  }
  return s;
}

const bricks = [0, 8, 16, 24].flatMap((y, i) =>
  [0, 16].map((x): Stone => [x + (i % 2) * 8, y, 16, 8]),
);
const fieldstones: Stone[] = [7, 6, 7, 6, 6].flatMap((h, i, all) => {
  const y = all.slice(0, i).reduce((sum, one) => sum + one, 0);
  const widths = [
    [9, 6, 10, 7],
    [7, 10, 6, 9],
    [11, 7, 8, 6],
    [6, 9, 7, 10],
    [8, 6, 11, 7],
  ][i];
  return widths.map((w, k): Stone => [
    i * 3 + widths.slice(0, k).reduce((sum, one) => sum + one, 0),
    y,
    w,
    h,
  ]);
});
/** Inca walls fit together with no two stones alike. */
const fitted: Stone[] = [
  [0, 0, 13, 10],
  [13, 0, 9, 14],
  [22, 0, 10, 9],
  [0, 10, 7, 11],
  [7, 10, 6, 11],
  [13, 14, 9, 7],
  [22, 9, 10, 12],
  [4, 21, 12, 11],
  [16, 21, 10, 11],
  [26, 21, 10, 11],
];

function cobbles(): Sprite {
  const s = buf(SPAN, 7);
  rect(s, 0, 0, SPAN, 6, "#7d6a62");
  rect(s, 0, 6, SPAN, 1, "#5d3528");
  let x = 0;
  for (const w of [7, 5, 8, 6, 6]) {
    rect(s, x, 0, w - 1, 5, "#cdbfae");
    rect(s, x, 4, w - 1, 1, "#a8988a");
    rect(s, x, 0, w, 2, "#f2e8d4");
    x += w;
  }
  return s;
}
function grass(light: string, base: string, dark: string): Sprite {
  const s = buf(SPAN, 9);
  for (let x = 0; x < SPAN; x++) {
    const deep = 4 + Math.floor(noise(x >> 1, 7) * 4);
    rect(s, x, 0, 1, deep, base);
    rect(s, x, 0, 1, 2, light);
    rect(s, x, deep - 1, 1, 2, dark);
  }
  return s;
}
function slab(): Sprite {
  const s = buf(SPAN, 6);
  rect(s, 0, 0, SPAN, 5, "#c9c3b4");
  rect(s, 0, 0, SPAN, 2, "#f4efdf");
  rect(s, 0, 5, SPAN, 1, "#4d4b58");
  for (const x of [11, 29]) rect(s, x, 2, 1, 3, "#8b8890");
  return s;
}

const ADOBE = { base: "#b56f45", light: "#c98557", dark: "#a05f3a", joint: "#8a4f33" };
const FIELD = { base: "#94805f", light: "#a99673", dark: "#7b6a50", joint: "#5a4c40" };
const INCA = { base: "#8b8a90", light: "#a5a4a6", dark: "#74737e", joint: "#4d4b58" };
const CLIFF = { base: "#96604a", light: "#ad7759", dark: "#83523f", joint: "#714536" };
const ground = (wall: Sprite, cap: Sprite) => ({ wall, cap });
/** Solid letters. `cliff` is how `#` looks in the gorge. */
export const GROUND: Record<string, { wall: Sprite; cap: Sprite }> = {
  "#": ground(masonry(bricks, ADOBE), cobbles()),
  t: ground(masonry(fieldstones, FIELD, 0.9), grass("#b9e66c", "#6fb544", "#3f7d3a")),
  r: ground(masonry(fitted, INCA, 0.9), slab()),
  cliff: ground(masonry(fitted, CLIFF), grass("#e9d98a", "#b9a552", "#7d6a3a")),
};

/** A stepped Andean cross. */
const CHAKANA = `
....yy....
....yy....
..yyyyyy..
..yyyyyy..
yyyy..yyyy
yyyy..yyyy
..yyyyyy..
..YYYYYY..
....YY....
....YY....
`;
function block(body: string, edge: [string, string], cross: string, shade: string): Sprite {
  const s = buf(16, 16);
  rect(s, 0, 0, 16, 16, INK);
  rect(s, 1, 1, 14, 14, edge[1]);
  rect(s, 1, 1, 13, 1, edge[0]);
  rect(s, 1, 1, 1, 13, edge[0]);
  rect(s, 2, 2, 12, 12, body);
  put(s, rows(CHAKANA, { y: cross, Y: shade }), 3, 3);
  return s;
}

/** A striped textile with a fringe. Its top edge is a pole. */
const AWNING = rows(
  `
wwwwwwwwwwwwwwww
bbbbbbbbbbbbbbbb
kkkkwwwwttttyyyy
kkkkwwwwttttyyyy
kkkkwwwwttttyyyy
kkkkwwwwttttyyyy
KKKKWWWWTTTTYYYY
iKKiiWWiiTTiiYYi
.ii..ii..ii..ii.
`,
  {
    w: "#fff3d6",
    b: "#8a5230",
    k: "#e8447a",
    K: "#b02c60",
    W: "#d8c3a0",
    t: "#17a398",
    T: "#0f7470",
    y: "#ffb52e",
    Y: "#d07f1e",
    i: INK,
  },
);
/** Planks tied on to two ropes of twisted grass. */
const BRIDGE = rows(
  `
lllllllilllllll.
pppppppippppppp.
pppppppippppppp.
PPPPPPPiPPPPPPPi
iriiiiiiiriiiiii
rrRrrRrrRrrRrrRr
iiriiiiiiiriiiii
`,
  { l: "#f5d596", p: "#c98f4e", P: "#96602f", r: "#d9b96a", R: "#a07c3c", i: INK },
);

/** A plain gold sun, `half` wide from its middle to its rim. */
function coin(half: number): Sprite {
  const s = buf(16, 16);
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 12; x++) {
      const [u, v] = [((x - 5.5) * 6) / half, y - 5.5];
      const far = Math.hypot(u, v);
      if (far > 6.1) continue;
      const ray = far < 4.4 && (Math.abs(u) < 1 || Math.abs(v) < 1 || Math.abs(u) === Math.abs(v));
      const c = far > 4.9 ? (u + v < 0 ? "#fff0a8" : "#e39a1c") : "#ffd23f";
      set(s, x + 2, y + 2, half > 2 && (far < 2.3 || ray) ? "#c9731a" : c);
      if (half > 2 && far < 1) set(s, x + 2, y + 2, "#fff0a8");
    }
  return outline(s);
}

/** Doors in Inca walls are wider at the foot. Golden light comes through this one. */
function gate(): Sprite {
  const s = buf(64, 64);
  const stones: Stone[] = [
    [0, 0, 20, 16],
    [20, 0, 24, 16],
    [44, 0, 20, 16],
  ];
  for (let y = 16; y < 64; y += 12)
    for (const x of [0, 32]) stones.push([x, y, 11, 12], [x + 11, y, 21, 12]);
  for (const [x, y, w, h] of stones) {
    rect(s, x, y, w, h, "#6f6253");
    rect(s, x, y, w - 1, h - 1, mix("#d6c6a2", "#bda984", noise(x, y)));
    rect(s, x, y, w - 1, 1, "#f1e6c8");
    rect(s, x, y + h - 2, w - 1, 1, "#a8946f");
  }
  for (let y = 16; y < 64; y++) {
    const half = 11 + Math.floor((y - 16) / 9);
    rect(s, 30 - half, y, half * 2 + 4, 1, "#5b4634");
    for (let x = 32 - half; x < 32 + half; x++) {
      const far = Math.hypot(x - 31.5, (y - 44) * 0.6) / 15;
      set(
        s,
        x,
        y,
        far < 0.45 ? "#fffbe2" : far < 0.75 ? "#fff0a8" : far < 1 ? "#ffdc6a" : "#ffc23d",
      );
    }
  }
  rect(s, 19, 14, 26, 2, "#5b4634");
  put(s, coin(6), 24, -1);
  // Steps in the top corners.
  for (const [x, y, w, h] of [
    [0, 0, 8, 4],
    [0, 4, 4, 4],
    [56, 0, 8, 4],
    [60, 4, 4, 4],
  ])
    for (let i = 0; i < w * h; i++) s.p[(y + Math.floor(i / w)) * 64 + x + (i % w)] = null;
  const framed = buf(66, 65);
  put(framed, s, 1, 1);
  return outline(framed);
}

/** Everything else, by letter. A coin has a frame for each part of its turn. */
export const TILES = {
  "?": [block("#c4502e", ["#f08a5a", "#8a2f22"], "#ffdc6a", "#eba63a")],
  x: [block("#7b6a66", ["#94827c", "#55474c"], "#66565a", "#5c4d52")],
  "=": [AWNING],
  "-": [BRIDGE],
  o: [6, 6, 6, 4, 1.4, 4].map(coin),
};
const PILE = `
.......bb.......
......SSSS......
.....SssssD.....
......sssD......
....SSSSSSSS....
...SsssssssDD...
....ssssssDD....
..SSSSS.SSSSSS..
.SssssD.SssssDD.
.SssssD.SssssDD.
..sDDD...sDDDD..
`;
/** Peru's: red, white and red, side by side. */
const FLAG = `
rrr.......
rrrwww.rrr
rrrwwwwrrr
rrrwwwwrrr
rrrwwwwrrr
RRRwwwwRRR
...WWW.RRR
`;
/** An apacheta: stones left by travelers at a high place, with a flag on a pole. */
function apacheta(reached: boolean): Sprite {
  const s = buf(18, 32);
  const [S, D, body] = reached
    ? ["#fff3d6", "#a8845c", "#dcbf92"]
    : ["#b9b6bd", "#77747f", "#96939c"];
  const pole = reached ? "#8a5230" : "#6b6470";
  rect(s, 7, reached ? 1 : 9, 2, reached ? 22 : 14, pole);
  put(s, rows(PILE, { S, D, s: body, b: pole }), 1, 20);
  if (reached) put(s, rows(FLAG, { r: "#e0202f", R: "#b01626", w: "#ffffff", W: "#dcd6dc" }), 8, 2);
  // Rolled up, and tied to the pole.
  else rect(s, 6, 11, 4, 7, "#aaa3ac");
  return outline(s);
}
/** Not reached yet, and reached. One pixel wider than a tile on each side. */
export const CHECKPOINT = [apacheta(false), apacheta(true)];
/** Four tiles each way, with a line around it. */
export const GATE = gate();
export const SOL = TILES.o[0];

/** How dark the ground is in the level's last rows, from the third last down. */
export const SHADE = [0, 0.14, 0.28];
