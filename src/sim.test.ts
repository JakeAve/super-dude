import { describe, expect, it } from "vite-plus/test";
import type { Input } from "./input";
import { ROOM } from "./room";
import { cameraX, newWorld, parseLevel, step, type World } from "./sim";
import { BUFFER, COYOTE, HERO_H, HERO_W, JUMP, MAX_FALL, RUN, STEP, TILE } from "./tuning";
import { fit } from "./view";

const AIR = ".".repeat(60);
const FLOOR = "#".repeat(60);
const flat = [...Array(9).fill(AIR), `..S${AIR.slice(3)}`, FLOOR].join("\n");

function go(world: World, seconds: number, input: Partial<Input> = {}, each?: () => void) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    step(world, { x: 0, y: 0, a: false, b: false, ...input });
    each?.();
  }
}
/** A hero already standing at the start. */
function standing(text = flat) {
  const world = newWorld(parseLevel(text));
  go(world, 0.1);
  expect(world.hero.grounded).toBe(true);
  return world;
}
/** How high a jump goes with A held this long. */
function height(hold: number) {
  const world = standing();
  const from = world.hero.y;
  let top = from;
  const look = () => (top = Math.min(top, world.hero.y));
  go(world, hold, { a: true }, look);
  go(world, 1, {}, look);
  return from - top;
}
/** How far a jump goes at full speed, walking or running. */
function distance(b: boolean) {
  const world = standing();
  go(world, 0.5, { x: 1, b });
  const from = world.hero.x;
  go(world, STEP, { x: 1, b, a: true });
  while (!world.hero.grounded) go(world, STEP, { x: 1, b, a: true });
  return world.hero.x - from;
}

describe("jumping", () => {
  it("goes higher the longer A is held", () => {
    expect(height(0.03)).toBeLessThan(2 * TILE);
    expect(height(0.15)).toBeGreaterThan(height(0.03) + TILE / 2);
    expect(height(0.5)).toBeGreaterThan(4 * TILE);
  });

  it("goes much farther at a run", () => {
    expect(distance(true)).toBeGreaterThan(distance(false) * 1.5);
  });

  it("keeps a run's speed when the thumb leaves B for A", () => {
    const world = standing();
    go(world, 0.5, { x: 1, b: true });
    go(world, 0.3, { x: 1, a: true });
    expect(world.hero.vx).toBe(RUN);
  });

  it("jumps once for each press", () => {
    const world = standing();
    go(world, 2, { a: true });
    expect(world.hero.grounded).toBe(true);
  });

  /** Walks off a ledge and presses A this long after. True if it jumped. */
  function late(wait: number) {
    const world = standing(["S...", "#...", "....", "....", "....", "...."].join("\n"));
    while (world.hero.grounded) go(world, STEP, { x: 1 });
    go(world, wait, { x: 1 });
    go(world, STEP, { x: 1, a: true });
    return world.hero.vy < 0;
  }
  it("still works just after walking off a ledge, and not later", () => {
    expect(late(COYOTE - 3 * STEP)).toBe(true);
    expect(late(COYOTE + 3 * STEP)).toBe(false);
  });

  /** Falls, and taps A this long before landing. True if it then jumped. */
  function early(ahead: number) {
    const drop = () => {
      const world = standing();
      world.hero.y -= 3 * TILE;
      world.hero.grounded = false;
      // No coyote time left over from standing.
      world.hero.coyote = 0;
      return world;
    };
    const timed = drop();
    let fall = 0;
    for (; !timed.hero.grounded; fall += STEP) go(timed, STEP);
    const world = drop();
    go(world, fall - ahead);
    go(world, STEP, { a: true });
    let jumped = false;
    go(world, ahead + 2 * STEP, {}, () => (jumped ||= world.hero.vy < 0));
    return jumped;
  }
  it("remembers a press just before landing, and not an earlier one", () => {
    expect(early(BUFFER - 3 * STEP)).toBe(true);
    expect(early(BUFFER + 3 * STEP)).toBe(false);
  });
});

describe("solid tiles", () => {
  it("are thicker than any step", () => {
    expect(Math.max(RUN, JUMP, MAX_FALL) * STEP).toBeLessThan(TILE);
  });

  it("hold the hero up, without a catch where they join", () => {
    const world = standing();
    let last = world.hero.x;
    go(world, 3, { x: 1, b: true }, () => {
      expect(world.hero.grounded).toBe(true);
      expect(world.hero.y).toBe(10 * TILE - HERO_H);
      expect(world.hero.x).toBeGreaterThan(last);
      last = world.hero.x;
    });
  });

  it("stop it flush at a wall and at the level's ends, on the ground and in the air", () => {
    const wall = [...Array(4).fill("......#..."), "..S...#...", "##########"].join("\n");
    for (const a of [false, true]) {
      const world = standing(wall);
      go(world, 1.5, { x: 1, b: true, a });
      expect(world.hero.x).toBe(6 * TILE - HERO_W);
      expect(world.hero.y).toBe(5 * TILE - HERO_H);
      go(world, 1.5, { x: -1, b: true, a });
      expect(world.hero.x).toBeCloseTo(0);
    }
  });

  it("stop a jump at a ceiling", () => {
    const world = standing(["....", "####", "....", "....", ".S..", "####"].join("\n"));
    let top = Infinity;
    go(world, 0.6, { a: true }, () => (top = Math.min(top, world.hero.y)));
    expect(top).toBe(2 * TILE);
    expect(world.hero.grounded).toBe(true);
  });
});

describe("the test room", () => {
  it("starts on the ground, and puts the hero back after a fall", () => {
    const world = standing(ROOM);
    const { x } = world.level.start;
    let farthest = 0;
    go(world, 3, { x: 1 }, () => (farthest = Math.max(farthest, world.hero.x)));
    expect(farthest).toBeGreaterThan(10 * TILE);
    expect(farthest).toBeLessThan(13 * TILE);
    go(world, 1);
    expect(world.hero.x).toBeGreaterThanOrEqual(x);
    expect(world.hero.grounded).toBe(true);
  });
});

describe("the picture", () => {
  it("follows the hero and stops at both ends", () => {
    expect(cameraX(0, 960, 400)).toBeCloseTo(0);
    expect(cameraX(500, 960, 400)).toBe(500 + HERO_W / 2 - 200);
    expect(cameraX(948, 960, 400)).toBe(560);
  });

  it("stops later by what the controls cover, and centers a level that is too small", () => {
    expect(cameraX(0, 960, 400, 90, 80)).toBe(-90);
    expect(cameraX(948, 960, 400, 90, 80)).toBe(640);
    expect(cameraX(50, 200, 400)).toBe(-100);
  });

  it("fills the screen with whole pixels, showing at least twelve rows", () => {
    expect(fit(844 * 3, 390 * 3)).toEqual({ scale: 6, w: 422, h: 195 });
    expect(fit(667 * 2, 375 * 2)).toEqual({ scale: 3, w: 445, h: 250 });
  });
});
