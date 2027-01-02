// A phone held sideways with the game on it, for the screen that asks for that.
import { HERO } from "./hero.ts";
import { buf, outline, put, rect, type Sprite } from "./pixels.ts";

function phone(): Sprite {
  const s = buf(72, 42);
  rect(s, 2, 1, 68, 40, "#fff3d6");
  rect(s, 1, 2, 70, 38, "#fff3d6");
  rect(s, 8, 5, 56, 32, "#a8d3ee");
  for (const [at, top] of [
    [20, 15],
    [44, 11],
    [58, 18],
  ])
    for (let x = 8; x < 64; x++) {
      const y = top + Math.abs(x - at);
      if (y >= 31) continue;
      rect(s, x, y, 1, 31 - y, "#8fa6d2");
      rect(s, x, y, 1, Math.max(0, Math.min(31, top + 6) - y), "#f5f8ff");
    }
  rect(s, 8, 31, 56, 6, "#6fb544");
  rect(s, 8, 31, 56, 1, "#b9e66c");
  put(s, HERO.stand[0], 25, 6);
  rect(s, 67, 16, 1, 10, "#8a5230");
  return outline(s);
}
export const PHONE = phone();
