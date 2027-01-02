// The name of the game in big letters, on the title screen.
import { buf, mix, outline, put, rect, rows, type Sprite } from "./pixels.ts";

const LETTERS: Record<string, string> = {
  S: ".##### ##.... ##.... .####. ....## ....## #####.",
  U: "##..## ##..## ##..## ##..## ##..## ##..## .####.",
  P: "#####. ##..## ##..## #####. ##.... ##.... ##....",
  E: "###### ##.... ##.... #####. ##.... ##.... ######",
  R: "#####. ##..## ##..## #####. ####.. ##.##. ##..##",
  D: "#####. ##..## ##..## ##..## ##..## ##..## #####.",
};
/** How big each of the letters' pixels is, and how thick the letters are. */
const BIG = 4;
const THICK = 3;
const TALL = 7 * BIG;

/** Lit from above, with a striped band through the middle like the hero's poncho. */
function face(y: number, light: string, dark: string) {
  if (y < 2) return "#fffbe2";
  if (y >= 13 && y < 15) return "#17a398";
  if (y === 12 || y === 15) return "#fff3d6";
  return mix(light, dark, y / TALL);
}

function word(text: string, light: string, dark: string, side: string): Sprite {
  const s = buf(text.length * 7 * BIG + THICK, TALL + THICK + 2);
  const flat = rows(
    text
      .split("")
      .map((l) => LETTERS[l].split(" "))
      .reduce((all, letter) => all.map((row, y) => `${row}.${letter[y]}`))
      .join(" "),
    { "#": side },
  );
  for (let deep = THICK; deep >= 0; deep--)
    flat.p.forEach((c, i) => {
      if (!c) return;
      const [x, y] = [(i % flat.w) * BIG, Math.floor(i / flat.w) * BIG];
      for (let row = y; row < y + BIG; row++)
        rect(
          s,
          x + 2 + deep - (deep ? 1 : 0),
          row + 1 + deep,
          BIG,
          1,
          deep ? side : face(row, light, dark),
        );
    });
  return outline(s);
}

function title(): Sprite {
  const top = word("SUPER", "#ffe27a", "#f09a2a", "#8a2f22");
  const bottom = word("DUDE", "#ff7a5c", "#c62a3a", "#5e1630");
  const s = buf(top.w, top.h + bottom.h + 1);
  put(s, top, 0, 0);
  put(s, bottom, Math.floor((top.w - bottom.w) / 2), top.h + 1);
  return s;
}
export const TITLE = title();
