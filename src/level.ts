// The levels, in the order they are played. `parseLevel` in sim.ts says what each letter is.
// Each is four stretches joined side by side: a village, terraces, a gorge and ruins.
// The backdrop follows them, so they keep that order. The village may be "", for none.
// Holes are at most three wide where walking should do, and five where it takes a run.
// Every hole either goes to the bottom or has sides of two, so nobody gets stuck.
// Each stretch after the first has a checkpoint, as near its start as potatoes and holes allow.
// A potato walks all over the first ground of the ruins, so there it is on the next.
import type { Place } from "./art/scenery";

export type Stage = {
  /** The whole level, for `parseLevel`. */
  text: string;
  /** The columns where the terraces, the gorge and the ruins start. */
  starts: [terraces: number, gorge: number, ruins: number];
  scenery: Place[];
};

function stage(
  stretches: [village: string, terraces: string, gorge: string, ruins: string],
  scenery: Place[],
): Stage {
  const grids = stretches.map((text) => text.trim().split("\n"));
  const [village, terraces, gorge] = grids.map((rows) => rows[0].length);
  const text = grids[3].map((_, row) => grids.map((rows) => rows[row] ?? "").join("")).join("\n");
  return { text, starts: [village, village + terraces, village + terraces + gorge], scenery };
}

/** A street. Blocks and awnings over safe ground, a dip to practise a gap in, then two real ones. */
const VILLAGE = `
......................................................................
......................................................................
......................................................................
......................................................................
............................o.o..........o............................
................?..........=====.................?....................
......................o.o...........................oo.......ooo......
.....................=====..........####...####.......................
...S....o.o.o....................p..####...####.......................
####################################################..#######...######
####################################################..#######...######
####################################################..#######...######
`;

/** Farming terraces going up. The wide dip is a safe place to find out what running is for. */
const TERRACES = `
......................................................................
......................................................................
......................................................................
............?.?.............ooo.......................?...............
................................................................oo....
.....................o.o.o.....................oo..............o..o...
................p.tttttttttt...tttttttt......................p........
..o.oC..tttttttttttttttttttt...tttttttt..o.o.p...ttttttttttttt......tt
tttttttttttttttttttttttttttt...tttttttttttttttt..ttttttttttttt......tt
tttttttttttttttttttttttttttt...tttttttttttttttt..ttttttttttttttttttttt
tttttttttttttttttttttttttttt...tttttttttttttttt..ttttttttttttttttttttt
tttttttttttttttttttttttttttt...tttttttttttttttt..ttttttttttttttttttttt
`;

/** Rope bridges with planks missing. The last hole is the first that needs a run. */
const GORGE = `
............................................................
............................................................
............................................................
....................?.......................................
..................................ooo............ooo........
................oo..............................o...o.......
...C......o.o...............................................
########--------..------####------...------#####.....#######
########................####...............#####.....#######
########................####...............#####.....#######
########................####...............#####.....#######
########................####...............#####.....#######
`;

/** Old stone walls: pillars to hop, one more running jump, and steps up to the sun gate. */
const RUINS = `
....................................................................................
....................................................................................
..............................................................................IIII..
...................?.?..................oo....................................IGGI..
..............ooo........ooo.....o........................ooo.................IGGI..
.........................................................o...o.........o.o.o..IGGI..
...o.o.op...........C..............rrrr........o.o.op................rrrrrrrrrrrrrrr
rrrrrrrrrrrrrr...rrrrrrrr...rrrrr..rrrr...rrrrrrrrrrrrrrr.....rrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrr...rrrrrrrr...rrrrr..rrrr...rrrrrrrrrrrrrrr.....rrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrr...rrrrrrrr...rrrrr..rrrr...rrrrrrrrrrrrrrr.....rrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrr...rrrrrrrr...rrrrr..rrrr...rrrrrrrrrrrrrrr.....rrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrr...rrrrrrrr...rrrrr..rrrr...rrrrrrrrrrrrrrr.....rrrrrrrrrrrrrrrrrrrrrr
`;

/** Down the terraces and up again, with no village to practise in. */
const HIGH_TERRACES = `
................................................
................................................
................................................
............?...................................
...................ooo...?......................
...S..o.o...................................o...
tttttttttt.......................o.o....tttttttt
ttttttttttttttttttt...........p.tttttt..tttttttt
ttttttttttttttttttt...tttttttttttttttt..tttttttt
ttttttttttttttttttt...tttttttttttttttt..tttttttt
ttttttttttttttttttt...tttttttttttttttt..tttttttt
ttttttttttttttttttt...tttttttttttttttt..tttttttt
`;

/** More holes than bridge, and a rock to rest on before the running jump. */
const HIGH_GORGE = `
.............................................
.............................................
......................?......................
.............................................
..................ooo.............ooo........
...........oo....................o...o.......
.C....o.o............####.....o..............
#####------..------..####...-----.....#######
#####................####.............#######
#####................####.............#######
#####................####.............#######
#####................####.............#######
`;

/** A tall pillar between two holes, then the gate. */
const HIGH_RUINS = `
................................................
................................................
..........................................IIII..
...?..........ooo...........?.............IGGI..
..................o..ooo..................IGGI..
.........C.......rrrr.............o.o.....IGGI..
.....p..rrrrrrr..rrrr..........p.rrrrrrrrrrrrrrr
rrrrrrrrrrrrrrr..rrrr...rrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrr..rrrr...rrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrr..rrrr...rrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrr..rrrr...rrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrr..rrrr...rrrrrrrrrrrrrrrrrrrrrrrr
`;

export const LEVELS: Stage[] = [
  stage(
    [VILLAGE, TERRACES, GORGE, RUINS],
    [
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
    ],
  ),
  stage(
    ["", HIGH_TERRACES, HIGH_GORGE, HIGH_RUINS],
    [
      // Terraces
      ["maize", 0],
      ["cantuta", 4],
      ["maize", 14],
      ["ichu", 21],
      ["maize", 41],
      // Gorge
      ["cactus", 50],
      ["ichu", 69],
      ["ichu", 88],
      // Ruins
      ["pot", 95],
      ["cantuta", 103],
      ["ichu", 112],
      ["cactus", 118],
      ["llama", 131],
    ],
  ),
];
