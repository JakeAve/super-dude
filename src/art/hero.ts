// The hero: a chullo with ear flaps and tassels, a striped poncho, and sandals. He faces right.
import { buf, outline, put, rect, rows, set, type Palette, type Sprite } from "./pixels.ts";

/** A frame is bigger than the hero's box, which starts here in it. His feet are on the last row. */
export const HERO_LEFT = 5;
export const HERO_TOP = 4;
const W = 22;
const H = 26;

const COLORS: Palette = {
  // Chullo: teal wool, darker teal, a cream and pink band, yellow tassels.
  t: "#17a398",
  T: "#0f7470",
  w: "#fff3d6",
  k: "#e8447a",
  y: "#ffcf3f",
  Y: "#d99a1e",
  // Skin, hair, eyes, mouth, teeth.
  s: "#c47f50",
  S: "#9c5c38",
  c: "#e08a68",
  h: "#2b1a1c",
  e: "#1c1018",
  m: "#6e2a22",
  // Poncho: crimson with stripes.
  p: "#d3352f",
  P: "#9c2130",
  // Trousers and sandals.
  n: "#3d3a66",
  N: "#2b2849",
  b: "#7a4a26",
};

const HAT = `
.....yy.......
....yyYy......
.....ttt......
...tttttttt...
..tttttttttT..
.wwkwwwkwwwkT.
.wkkkwkkkwkkT.
.ttttttttttTT.
`;
const SMILE = `
.tthhssssssht.
.tttsesssses..
.tttsesssses..
..tScsmwwmsc..
...Ssssmmss...
`;
const WINCE = `
.tthhesssseht.
.tttssessess..
.tttsesssses..
..tScsmmmmsc..
...SssmkkmS...
`;
const PONCHO = `
....pppppp....
...pppppppp...
..ppyyyyyyPp..
..pwkwkwkwkP..
.ppyyyyyyyyPp.
.PPpPpPpPpPpP.
`;
/** Lifted by the air on the way down. */
const FLYING = `
....pppppp....
..pppppppppp..
.ppyyyyyyyyPp.
ppwkwkwkwkwkPp
PyyyyyyyyyyyyP
.P.pPpPpPpP.P.
`;
// The far leg is darker. The top row shows only when the body is a pixel higher.
const STAND = `
....nnnNNN....
....nnnNNN....
....nn..NN....
....ss..SS....
....bbb.bbb...
`;
const WIDE = `
....NNNnnn....
...NNN.nnnn...
..NN.....nn...
.bS.......ss..
.b........bbb.
`;
const DOWN = `
....NNNnnn....
....NNNnnn....
..NNN...nn....
.bS.....ss....
.b......bbb...
`;
const PASS = `
.....nnnNN....
.....nnnNN....
.....nnNN.....
....ss.Sb.....
....bbb.b.....
`;
const LEAP = `
....NNNnnnn...
...NNN.nnnn...
..NNN...sss...
.bSS....bbb...
.bb...........
`;
const DANGLE = `
....NNNnnn....
...NNN..nnn...
...NN....nn...
...SS....sss..
...bb.....bb..
`;
/** The far leg takes the near one's place, for the other half of the run. */
const swap = (legs: string) =>
  legs.replace(/[nNsS]/g, (c) => (c < "a" ? c.toLowerCase() : c.toUpperCase()));

type Hand = [x: number, y: number];
type Pose = { face?: string; poncho?: string; up?: number; tassel?: Hand; hands: Hand[] };
function pose(legs: string, { face = SMILE, poncho = PONCHO, up = 0, tassel, hands }: Pose) {
  const s = buf(W, H);
  const [x, y] = tassel ?? [5, 17];
  put(s, rows(legs, COLORS), 4, 21);
  put(s, rows(poncho, COLORS), 4, 16 - up);
  for (const [hx, hy] of hands) {
    // A raised arm shows its sleeve.
    if (hy < 18) {
      const shoulder = hx < W / 2 ? 6 : 14;
      for (let t = 0; t < 1; t += 0.2)
        rect(
          s,
          Math.round(hx + (shoulder - hx) * t),
          Math.round(hy + 1 + (17 - hy) * t) - up,
          2,
          2,
          COLORS.w,
        );
    }
    set(s, hx, hy - up, COLORS.s);
    set(s, hx + 1, hy - up, COLORS.s);
    set(s, hx, hy + 1 - up, COLORS.S);
    set(s, hx + 1, hy + 1 - up, COLORS.s);
  }
  put(s, rows(HAT + face, COLORS), 4, 3 - up);
  const cord = { x: Math.round((x + 6) / 2), y: Math.round((y + 15) / 2) };
  set(s, cord.x, cord.y - up, COLORS.t);
  set(s, x, y - up, COLORS.y);
  set(s, x + 1, y - up, COLORS.y);
  set(s, x, y + 1 - up, COLORS.Y);
  set(s, x + 1, y + 1 - up, COLORS.y);
  return outline(s);
}
const stride = (swing: 0 | 1): Sprite[] =>
  [WIDE, DOWN, PASS].map((legs, i) =>
    pose(swing ? swap(legs) : legs, {
      up: i === 2 ? 1 : 0,
      tassel: [i === 2 ? 3 : 2, 15 + (i % 2)],
      hands: [i === 2 ? [14, 20] : swing ? [17, 18] : [2, 19]],
    }),
  );

/** Every frame is the same size. */
export const HERO = {
  stand: [
    pose(STAND, {
      hands: [
        [4, 20],
        [16, 20],
      ],
    }),
  ],
  run: [...stride(0), ...stride(1)],
  jump: [
    pose(LEAP, {
      tassel: [4, 18],
      hands: [
        [18, 11],
        [3, 19],
      ],
    }),
  ],
  fall: [
    pose(DANGLE, {
      poncho: FLYING,
      tassel: [2, 12],
      hands: [
        [2, 16],
        [18, 16],
      ],
    }),
  ],
  hurt: [
    pose(DANGLE, {
      face: WINCE,
      poncho: FLYING,
      tassel: [1, 11],
      hands: [
        [1, 15],
        [19, 15],
      ],
    }),
  ],
  cheer: [
    pose(STAND, {
      hands: [
        [2, 11],
        [18, 11],
      ],
    }),
  ],
};
