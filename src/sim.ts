// The rules: no DOM, no canvas. Every number that sets the feel is in tuning.ts.
import type { Input } from "./input";
import * as tune from "./tuning";
import { HERO_H, HERO_W, STEP, TILE } from "./tuning";

/** A grid of characters: `#` is solid, `S` is where the hero stands at the start, `.` is air. */
export type Level = {
  rows: string[];
  /** In pixels. */
  width: number;
  height: number;
  start: { x: number; y: number };
};
export type Hero = {
  /** Top left corner. */
  x: number;
  y: number;
  /** Where it was a step ago, for drawing in between. */
  wasX: number;
  wasY: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  grounded: boolean;
  /** Seconds left in which a jump still works after leaving the ground. */
  coyote: number;
  /** Seconds left in which an early press still jumps on landing. */
  buffer: number;
  /** A was down in the last step. */
  held: boolean;
};
export type World = { level: Level; hero: Hero };

export function parseLevel(text: string): Level {
  const rows = text.trim().split("\n");
  const row = rows.findIndex((line) => line.includes("S"));
  if (row < 0) throw new Error("The level has no S to start from.");
  if (rows.some((line) => line.length !== rows[0].length))
    throw new Error("The level's rows are not all the same length.");
  return {
    rows,
    width: rows[0].length * TILE,
    height: rows.length * TILE,
    start: {
      x: rows[row].indexOf("S") * TILE + (TILE - HERO_W) / 2,
      y: (row + 1) * TILE - HERO_H,
    },
  };
}

/** Past either end is solid. Above and below is air. */
export function solidAt({ rows }: Level, col: number, row: number) {
  return col < 0 || col >= rows[0].length || rows[row]?.[col] === "#";
}

const heroAt = ({ x, y }: { x: number; y: number }): Hero => ({
  x,
  y,
  wasX: x,
  wasY: y,
  vx: 0,
  vy: 0,
  facing: 1,
  grounded: false,
  coyote: 0,
  buffer: 0,
  held: false,
});

export const newWorld = (level: Level): World => ({ level, hero: heroAt(level.start) });

const toward = (from: number, to: number, by: number) =>
  from < to ? Math.min(to, from + by) : Math.max(to, from - by);

function steer(hero: Hero, { x, b }: Input) {
  const { vx, grounded } = hero;
  if (!x) {
    const friction = grounded ? tune.FRICTION : tune.AIR_FRICTION;
    hero.vx = toward(vx, 0, friction * STEP);
    return;
  }
  hero.facing = x;
  const top = b ? tune.RUN : tune.WALK;
  const along = vx * x;
  // Letting go of B in the air keeps the speed, so a thumb can leave B to press A.
  if (along > top && !grounded) return;
  const rate =
    along < 0
      ? grounded
        ? tune.TURN
        : tune.AIR_TURN
      : along > top
        ? tune.FRICTION
        : grounded
          ? tune.ACCEL
          : tune.AIR_ACCEL;
  hero.vx = toward(vx, x * top, rate * STEP);
}

function jump(hero: Hero, { a }: Input) {
  hero.coyote = hero.grounded ? tune.COYOTE : hero.coyote - STEP;
  hero.buffer = a && !hero.held ? tune.BUFFER : hero.buffer - STEP;
  hero.held = a;
  if (hero.buffer > 0 && hero.coyote > 0) {
    hero.vy = -tune.JUMP;
    hero.coyote = hero.buffer = 0;
    hero.grounded = false;
  }
  const gravity = hero.vy >= 0 ? tune.FALL_GRAVITY : a ? tune.RISE_GRAVITY : tune.CUT_GRAVITY;
  hero.vy = Math.min(tune.MAX_FALL, hero.vy + gravity * STEP);
}

/** True if the hero's box overlaps anything solid. Only touching does not count. */
function blocked(level: Level, { x, y }: Hero) {
  for (let row = Math.floor(y / TILE); row * TILE < y + HERO_H; row++)
    for (let col = Math.floor(x / TILE); col * TILE < x + HERO_W; col++)
      if (solidAt(level, col, row)) return true;
  return false;
}

/** One way at a time. No step is as long as a tile, so nothing is passed through. */
function move(level: Level, hero: Hero) {
  hero.x += hero.vx * STEP;
  if (blocked(level, hero)) {
    hero.x =
      hero.vx > 0
        ? Math.floor((hero.x + HERO_W) / TILE) * TILE - HERO_W
        : Math.ceil(hero.x / TILE) * TILE;
    hero.vx = 0;
  }
  hero.y += hero.vy * STEP;
  hero.grounded = false;
  if (blocked(level, hero)) {
    hero.grounded = hero.vy > 0;
    hero.y = hero.grounded
      ? Math.floor((hero.y + HERO_H) / TILE) * TILE - HERO_H
      : Math.ceil(hero.y / TILE) * TILE;
    hero.vy = 0;
  }
}

/** Moves the world on by STEP seconds. */
export function step(world: World, input: Input) {
  const { level, hero } = world;
  hero.wasX = hero.x;
  hero.wasY = hero.y;
  // First, so the step that takes off already keeps its speed like the rest of the air.
  jump(hero, input);
  steer(hero, input);
  move(level, hero);
  // Still held, so a jump held through the fall does not start another.
  if (hero.y > level.height) world.hero = { ...heroAt(level.start), held: hero.held };
}

/**
 * The left edge of the picture, with the hero in the middle until an end of the level is reached.
 * `left` and `right` are how much of each side is under the controls, and may show past the end.
 */
export function cameraX(heroX: number, levelW: number, viewW: number, left = 0, right = 0) {
  const last = levelW + right - viewW;
  if (last < -left) return (levelW - viewW) / 2;
  return Math.max(-left, Math.min(last, heroX + HERO_W / 2 - viewW / 2));
}
