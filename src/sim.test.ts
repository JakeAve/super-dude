import { describe, expect, it } from "vite-plus/test";
import type { Input } from "./input";
import { LEVELS } from "./level";
import { cameraX, type Event, newWorld, parseLevel, step, type World } from "./sim";
import {
  BOUNCE,
  BUFFER,
  CONDOR_W,
  COYOTE,
  ENEMY_H,
  ENEMY_W,
  HERO_H,
  HERO_W,
  HURT_PAUSE,
  JUMP,
  LLAMA_BACK,
  MAX_FALL,
  RUN,
  SQUASH,
  STEP,
  STOMP_DEPTH,
  TILE,
  WAKE,
  WIN_PAUSE,
} from "./tuning";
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

describe("ledges", () => {
  it("let the hero up through them, and hold him on top", () => {
    const world = standing(["....", "....", "====", "....", ".S..", "####"].join("\n"));
    go(world, 1, { a: true });
    expect(world.hero.grounded).toBe(true);
    expect(world.hero.y).toBe(2 * TILE - HERO_H);
  });
});

/** Like `go`, and returns everything that happened. */
function happens(world: World, seconds: number, input: Partial<Input> = {}) {
  const all: Event[] = [];
  go(world, seconds, input, () => all.push(...world.events));
  return all;
}

describe("coins and blocks", () => {
  it("give a block's coin once, then it is spent", () => {
    const world = standing(["....", ".?..", "....", "....", ".S..", "####"].join("\n"));
    expect(happens(world, 0.5, { a: true })).toEqual(["jump", "bump", "coin"]);
    expect(world.tiles[1][1]).toBe("x");
    go(world, 0.1);
    expect(happens(world, 0.5, { a: true })).toEqual(["jump"]);
    expect(world.coins).toBe(1);
  });

  it("hit only the block over most of the hero's head", () => {
    const world = standing(["....", ".??.", "....", "....", ".S..", "####"].join("\n"));
    world.hero.x = 2 * TILE - HERO_W / 2 + 2;
    go(world, 0.5, { a: true });
    expect(world.tiles[1].join("")).toBe(".?x.");
  });

  it("take a coin once", () => {
    const world = standing("S.o..\n#####");
    expect(happens(world, 1, { x: 1 })).toEqual(["coin"]);
    expect(happens(world, 1, { x: -1 })).toEqual([]);
    expect(world.coins).toBe(1);
  });
});

describe("potatoes", () => {
  const field = (row: string) => [...Array(9).fill(AIR), row.padEnd(60, "."), FLOOR].join("\n");
  /** The hero above the floor by `up`, with his left edge `dx` from the first potato's. */
  function over(row: string, up: number, dx = 0) {
    const world = newWorld(parseLevel(field(row)));
    world.hero.x = world.enemies[0].x + dx;
    world.hero.y = 10 * TILE - HERO_H - up;
    return world;
  }
  const upTo = (world: World, event: Event, input: Partial<Input> = {}) => {
    const all: Event[] = [];
    for (let i = 0; i < 2 / STEP && !all.includes(event); i++)
      all.push(...happens(world, STEP, input));
    return all;
  };
  /** How high the hero's feet go after a stomp. */
  function bounce(a: boolean) {
    const world = over("S....p", 3 * TILE);
    world.hero.held = a;
    expect(upTo(world, "stomp", { a })).toEqual(["stomp"]);
    const from = world.hero.y;
    while (world.hero.vy < 0) go(world, STEP, { a });
    return from - world.hero.y;
  }

  it("are stomped by landing on one, which lies flat and then goes", () => {
    const world = over("S....p", 3 * TILE);
    expect(upTo(world, "stomp")).toEqual(["stomp"]);
    expect(world.hero.vy).toBe(-BOUNCE);
    // Back down on the same spot while it lies there.
    world.hero.vy = 0;
    expect(happens(world, SQUASH - 3 * STEP)).toEqual([]);
    expect(world.enemies).toHaveLength(1);
    go(world, 5 * STEP);
    expect(world.enemies).toHaveLength(0);
  });

  it("bounce the hero, higher with A held", () => {
    expect(bounce(false)).toBeGreaterThan(TILE);
    expect(bounce(true)).toBeGreaterThan(bounce(false) + TILE);
  });

  it("do not give a second jump in the air", () => {
    const world = over("S....p", 3 * TILE);
    world.hero.coyote = 1;
    upTo(world, "stomp");
    expect(happens(world, 0.1, { a: true })).toEqual([]);
  });

  it("are stomped by the fastest fall and run, coming down anywhere on the upper part", () => {
    for (const vx of [-RUN, 0, RUN])
      for (let up = ENEMY_H; up >= ENEMY_H - STOMP_DEPTH; up -= 0.5) {
        const world = over("S....p", up, vx > 0 ? -HERO_W : vx < 0 ? ENEMY_W : 0);
        world.hero.vx = vx;
        world.hero.vy = MAX_FALL;
        expect(happens(world, STEP, { x: Math.sign(vx) as Input["x"], b: true })).toEqual([
          "stomp",
        ]);
      }
  });

  it("hurt from the side, walking or running, then everything starts over", () => {
    for (const b of [false, true]) {
      const world = standing(field("S.op....p"));
      world.enemies[1].squashed = 0;
      expect(upTo(world, "hurt", { x: 1, b })).toEqual(["coin", "hurt"]);
      const { x, y } = world.hero;
      expect(happens(world, HURT_PAUSE - 2 * STEP, { x: 1, a: true })).toEqual([]);
      expect([world.hero.x, world.hero.wasX, world.hero.y]).toEqual([x, x, y]);
      expect(happens(world, 4 * STEP)).toEqual([]);
      expect(world.hurt).toBeNull();
      expect(world.coins).toBe(0);
      expect(world.hero.x).toBe(world.level.start.x);
      expect(world.enemies.map((e) => e.squashed)).toEqual([null, null]);
    }
  });

  it("hurt when one walks into a hero who stands still", () => {
    expect(upTo(standing(field("S..p")), "hurt")).toEqual(["hurt"]);
  });

  it("hurt a hero who rises into one from below", () => {
    const world = standing(["....", "....", ".p..", "====", "....", ".S..", "####"].join("\n"));
    world.hero.x = world.enemies[0].x;
    expect(upTo(world, "hurt", { a: true })).toEqual(["jump", "hurt"]);
  });

  it("are both stomped when the hero lands on two", () => {
    const world = over("S....pp", 3 * TILE);
    expect(upTo(world, "stomp")).toEqual(["stomp", "stomp"]);
  });

  it("do no harm to a hero who bounces off one onto its neighbor", () => {
    const world = over("S....pp", ENEMY_H - STOMP_DEPTH + 1, 1);
    world.hero.vx = RUN;
    expect(happens(world, STEP, { x: 1, b: true })).toEqual(["stomp"]);
    const neighbor = world.enemies[1];
    expect(happens(world, 2 * STEP, { x: 1, b: true })).toEqual([]);
    expect(world.hero.x + HERO_W).toBeGreaterThan(neighbor.x);
    expect(world.hero.y + HERO_H).toBeGreaterThan(neighbor.y);
    expect(neighbor.squashed).toBeNull();
  });

  it("are stomped as they turn", () => {
    for (let wait = 0; wait < 10; wait++) {
      const world = standing(field("S...#......p"));
      const [potato] = world.enemies;
      while (potato.facing < 0) go(world, STEP);
      potato.facing = -1;
      go(world, wait * STEP);
      world.hero.x = potato.x - HERO_W / 2;
      world.hero.y = potato.y - HERO_H - 1;
      world.hero.vy = MAX_FALL;
      expect(upTo(world, "stomp")).toEqual(["stomp"]);
    }
  });

  it("turn at a wall and at a ledge, and never leave the ground", () => {
    const world = standing(["S.........", "##........", "...#..p...", "...#####.."].join("\n"));
    const [potato] = world.enemies;
    let [least, most] = [Infinity, 0];
    go(world, 10, {}, () => {
      least = Math.min(least, potato.x);
      most = Math.max(most, potato.x);
    });
    expect(least).toBeCloseTo(4 * TILE, 0);
    expect(most).toBeCloseTo(8 * TILE - ENEMY_W, 0);
    expect(potato.y).toBe(3 * TILE - ENEMY_H);
  });

  it("stand still until the hero comes near", () => {
    const world = standing(field(`S${".".repeat(39)}p`));
    const [potato] = world.enemies;
    const { x } = potato;
    go(world, 2);
    expect(potato.x).toBe(x);
    world.hero.x = x - WAKE + 1;
    go(world, 1);
    expect(potato.x).toBeLessThan(x);
  });

  it("come back after a fall", () => {
    const world = standing(["S.........", "##........", "......p...", "...#####.."].join("\n"));
    const before = newWorld(world.level).enemies;
    world.enemies = [];
    world.hero.y = world.level.height + 1;
    expect(upTo(world, "die")).toEqual(["die"]);
    expect(world.enemies).toEqual(before);
  });
});

describe("llamas", () => {
  const meadow = [...Array(9).fill(AIR), `..S...L${AIR.slice(7)}`, FLOOR].join("\n");
  /** How high the hero gets after dropping onto the llama. */
  function spring(a: boolean) {
    const world = standing(meadow);
    const [llama] = world.level.llamas;
    Object.assign(world.hero, { x: llama.x, y: llama.y - HERO_H - TILE, grounded: false });
    world.hero.held = a;
    let top = llama.y;
    const all: Event[] = [];
    go(world, 1, { a }, () => {
      all.push(...world.events);
      if (all.includes("spring")) top = Math.min(top, world.hero.y + HERO_H);
    });
    expect(all).toContain("spring");
    return llama.y - top;
  }

  it("throw the hero who lands on one, much higher with A held", () => {
    expect(spring(false)).toBeGreaterThan(TILE);
    expect(spring(true)).toBeGreaterThan(7 * TILE);
  });

  it("are walked past from the side", () => {
    const world = standing(meadow);
    expect(happens(world, 1.5, { x: 1 })).toEqual([]);
    expect(world.hero.x).toBeGreaterThan(world.level.llamas[0].x + TILE);
    expect(world.hero.y + HERO_H).toBe(world.level.llamas[0].y + LLAMA_BACK);
  });
});

describe("condors", () => {
  const gorge = [
    ...Array(9).fill(".".repeat(30)),
    `S${".".repeat(29)}`,
    `####V${".".repeat(14)}v${"#".repeat(10)}`,
  ].join("\n");
  /** Walks on until the condor alone holds the hero. */
  function aboard() {
    const world = standing(gorge);
    while (world.hero.x < 4 * TILE) go(world, STEP, { x: 1 });
    go(world, 0.3);
    return { world, condor: world.condors[0] };
  }

  it("wait for the hero, then carry him over and stay while he is on", () => {
    const world = standing(gorge);
    go(world, 2);
    expect(world.condors[0].x).toBe(world.condors[0].from);
    const { world: flown, condor } = aboard();
    go(flown, 5);
    expect(condor.x).toBe(condor.to);
    expect(flown.hero.grounded).toBe(true);
    go(flown, 1.5, { x: 1 });
    expect(flown.hero.x).toBeGreaterThan(21 * TILE);
  });

  it("keep a hero who holds right from walking off on the way", () => {
    const { world } = aboard();
    go(world, 6, { x: 1 });
    expect(world.hero.x).toBeGreaterThan(21 * TILE);
    expect(world.hero.y).toBe(9 * TILE - HERO_H + TILE);
  });

  it("leave a hero who lands by its head where he landed", () => {
    const { world, condor } = aboard();
    const x = condor.x + CONDOR_W - HERO_W;
    Object.assign(world.hero, { x, y: condor.y - HERO_H - 1, grounded: false });
    go(world, 0.3);
    expect(world.hero.x - condor.x).toBeCloseTo(CONDOR_W - HERO_W, 0);
  });

  it("wait under a hero who jumps straight up, and catch him again", () => {
    const { world, condor } = aboard();
    const at = condor.x;
    go(world, 0.4, { a: true });
    expect(condor.x).toBe(at);
    go(world, 1);
    expect(world.hero.grounded).toBe(true);
    expect(condor.x).toBeGreaterThan(at);
  });

  it("go back for a hero who has gone back", () => {
    const { world, condor } = aboard();
    world.hero.x = TILE;
    world.hero.y = 10 * TILE - HERO_H;
    go(world, 5);
    expect(condor.x).toBe(condor.from);
  });

  it("need somewhere to fly to", () => {
    expect(() => parseLevel("S.V.\n####")).toThrow("fly to");
  });
});

describe("the schnauzer", () => {
  const street = (row: string) => [...Array(9).fill(AIR), row.padEnd(60, "."), FLOOR].join("\n");

  it("follows once met, and sees off the next potato, only that once", () => {
    const world = standing(street("S..D.....p.......p"));
    expect(world.dog!.mood).toBe("waiting");
    const all = happens(world, 1.5, { x: 1 });
    expect(all).toEqual(["bark", "bark"]);
    expect(world.dog!.mood).toBe("leaving");
    expect(world.hurt).toBeNull();
    expect(happens(world, 2, { x: 1 })).toContain("hurt");
  });

  it("is still at the hero's side after a restart from a checkpoint", () => {
    const world = standing(street("S..D.....C"));
    go(world, 2, { x: 1 });
    expect(world.passed).toBe(1);
    world.hero.y = world.level.height + 1;
    go(world, STEP);
    expect(world.dog!.mood).toBe("following");
    expect(Math.abs(world.dog!.x - world.hero.x)).toBeLessThan(3 * TILE);
  });

  it("waits again after a fall", () => {
    const world = standing(street("S..D"));
    go(world, 1, { x: 1 });
    expect(world.dog!.mood).toBe("following");
    world.hero.y = world.level.height + 1;
    go(world, STEP);
    expect(world.dog).toEqual(newWorld(world.level).dog);
  });
});

describe("the ends of a try", () => {
  it("put everything back after a fall", () => {
    const world = standing(["......", ".?....", "......", "......", ".So...", "###..."].join("\n"));
    go(world, 0.5, { a: true });
    const all = happens(world, 0.3, { x: 1 });
    expect(world.coins).toBe(2);
    while (!all.includes("die")) all.push(...happens(world, STEP, { x: 1 }));
    expect(world.coins).toBe(0);
    expect(world.tiles).toEqual(world.level.rows.map((row) => row.split("")));
    expect(world.hero.x).toBe(world.level.start.x);
  });

  it("stop the hero and the clock at the goal, and wait there", () => {
    const world = standing("SoG?....\n########");
    expect(happens(world, WIN_PAUSE * 3, { x: 1, b: true })).toEqual(["coin", "win"]);
    expect(world.hero.vx).toBe(0);
    expect(world.won).toBeGreaterThan(WIN_PAUSE);
    expect([world.coins, world.level.coins]).toEqual([1, 2]);
    expect(world.time).toBeGreaterThan(0.1);
    expect(world.time).toBeLessThan(1);
  });

  it("start the clock again after a fall", () => {
    const world = standing();
    go(world, 1);
    expect(world.time).toBeCloseTo(1.1);
    world.hero.y = world.level.height + 1;
    go(world, STEP);
    expect(world.time).toBe(0);
  });
});

describe("checkpoints", () => {
  /** Two coins and a block before the first checkpoint, then a coin, a second checkpoint and a hole. */
  const text = [
    "....................",
    "....?...............",
    "....................",
    "....................",
    ".S.oo..C..o..C......",
    "################..##",
  ].join("\n");
  const spot = (world: World, i: number) => world.level.checkpoints[i].x;
  const walkTo = (world: World, x: number) => {
    const all: Event[] = [];
    while (world.hero.x < x) all.push(...happens(world, STEP, { x: 1 }));
    return all;
  };
  const fall = (world: World) => {
    world.hero.y = world.level.height + 1;
    expect(happens(world, STEP)).toEqual(["die"]);
  };

  it("are where the hero goes back to after a fall, each time, with the clock still running", () => {
    const world = standing(text);
    world.hero.x = 4 * TILE;
    expect(happens(world, 0.6, { a: true })).toEqual(["jump", "coin", "bump", "coin"]);
    expect(walkTo(world, spot(world, 0))).toEqual(["checkpoint"]);
    const { coins } = world;
    const tiles = structuredClone(world.tiles);
    for (let tries = 0; tries < 3; tries++) {
      expect(walkTo(world, 11 * TILE)).toEqual(["coin"]);
      expect(world.coins).toBe(coins + 1);
      const { time } = world;
      fall(world);
      expect(world.hero.x).toBe(spot(world, 0));
      expect([world.coins, world.tiles]).toEqual([coins, tiles]);
      expect(world.time).toBeGreaterThan(time);
      go(world, 0.1);
      expect(world.hero.grounded).toBe(true);
    }
  });

  it("are where he goes back to after a potato, with the potatoes as they were", () => {
    const world = standing(["..........", "S.p.C...p.", "##########"].join("\n"));
    world.enemies.shift();
    world.hero.x = spot(world, 0);
    go(world, STEP);
    const enemies = structuredClone(world.enemies);
    for (let tries = 0; tries < 2; tries++) {
      while (world.hurt === null) go(world, STEP, { x: 1 });
      while (world.hurt !== null) go(world, STEP);
      expect(world.hero.x).toBe(spot(world, 0));
      expect(world.enemies).toEqual(enemies);
    }
  });

  it("count when jumped over", () => {
    const world = standing(text);
    world.hero.x = 5 * TILE;
    const all = happens(world, 0.1, { a: true });
    while (!all.includes("checkpoint"))
      all.push(...happens(world, STEP, { x: 1, a: true, b: true }));
    expect(world.hero.grounded).toBe(false);
    expect(all).toEqual(["jump", "checkpoint"]);
    fall(world);
    expect([world.hero.x, world.hero.y]).toEqual([spot(world, 0), 5 * TILE - HERO_H]);
  });

  it("are never undone by going back", () => {
    const world = standing(text);
    walkTo(world, spot(world, 1));
    expect(world.passed).toBe(2);
    expect(happens(world, 1.5, { x: -1 })).not.toContain("checkpoint");
    expect(world.hero.x).toBeLessThan(spot(world, 0));
    expect(walkTo(world, spot(world, 1))).not.toContain("checkpoint");
    go(world, 0.5, { x: -1 });
    fall(world);
    expect(world.hero.x).toBe(spot(world, 1));
  });

  it("never let a coin count twice", () => {
    const world = standing(text);
    for (const to of [5, 9, 11, 12, 14, 15]) {
      walkTo(world, to * TILE);
      fall(world);
      const left = world.tiles.flat().filter((tile) => "o?".includes(tile)).length;
      expect(world.coins + left).toBe(world.level.coins);
    }
  });
});

/** Where the bot below has to run in each level, by column, for the holes too wide to walk over. */
const RUNS: [from: number, to: number][][] = [
  [
    [183, 196],
    [252, 265],
  ],
  [[76, 88]],
  [],
  [],
  [],
  [[153, 167]],
  [
    [46, 60],
    [149, 163],
  ],
  [[170, 184]],
  [
    [104, 118],
    [157, 171],
  ],
  [
    [68, 82],
    [161, 175],
    [269, 283],
  ],
];

describe.each(LEVELS.map(({ text, starts }, i) => ({ text, starts, runs: RUNS[i] ?? [] })))(
  "level %$",
  ({ text, starts, runs }) => {
    it("has rows of one length, and only letters the game knows", () => {
      const { rows } = parseLevel(text);
      expect(new Set(rows.map((row) => row.length)).size).toBe(1);
      expect(rows.join("")).toMatch(/^[.S#tr?=\-oGI]+$/);
    });

    /** Passed each checkpoint in turn, and fell, so the hero is back at it. */
    const respawns = parseLevel(text).checkpoints.map(({ x }, i) => {
      const world = newWorld(parseLevel(text));
      world.hero.x = x;
      step(world, { x: 0, y: 0, a: false, b: false });
      world.hero.y = world.level.height + 1;
      step(world, { x: 0, y: 0, a: false, b: false });
      return { i, x, world };
    });
    it("has a checkpoint for each stretch after the first, on level ground", () => {
      const { rows, checkpoints } = parseLevel(text);
      expect(checkpoints).toHaveLength(starts.filter((col) => col > 0).length);
      for (const { x, y } of checkpoints) {
        const [col, row] = [Math.floor(x / TILE), (y + HERO_H) / TILE];
        for (const at of [col - 1, col, col + 1]) {
          expect("#tr").toContain(rows[row][at]);
          expect(rows[row - 1][at] + rows[row - 2][at]).toMatch(/^[.o]+$/);
        }
      }
    });
    it.each(respawns)("is safe to stand still in at checkpoint $i", ({ x, world: from }) => {
      const world = structuredClone(from);
      expect(happens(world, 60)).toEqual([]);
      expect(world.hero.x).toBe(x);
    });

    it("stands every potato on solid ground", () => {
      const { rows, enemies } = parseLevel(text);
      expect(enemies.length).toBeGreaterThan(0);
      for (const { x, y } of enemies)
        expect("#tr").toContain(rows[(y + ENEMY_H) / TILE][Math.floor(x / TILE)]);
    });

    /**
     * Stands still on a condor in flight.
     * Holds right, and presses A this many pixels before a hole or a wall, and when a potato is near.
     * Runs in these columns. Returns the seconds taken, or where it died.
     */
    function play(ahead: number, runs: [from: number, to: number][], world = standing(text)) {
      const tile = (col: number, row: number) => !".oSGI".includes(world.tiles[row]?.[col] ?? ".");
      const filled = (col: number, row: number) =>
        tile(col, row) ||
        world.condors.some(
          (c) => c.y === row * TILE && c.x < (col + 1) * TILE && c.x + CONDOR_W > col * TILE,
        );
      for (let seconds = 0; seconds < 120; seconds += STEP) {
        const { x, y, vy, grounded } = world.hero;
        const col = Math.floor((x + HERO_W + ahead) / TILE);
        const row = Math.round((y + HERO_H) / TILE);
        const potato = world.enemies.some(
          (e) =>
            e.squashed === null && e.y + ENEMY_H === row * TILE && e.x > x && e.x - x < 3 * TILE,
        );
        const flying =
          grounded &&
          world.condors.some(
            (c) => c.y === y + HERO_H && c.x < c.to && x + HERO_W > c.x && x < c.x + CONDOR_W,
          ) &&
          !tile(Math.floor(x / TILE), row) &&
          !tile(Math.floor((x + HERO_W - 1) / TILE), row);
        const a = grounded ? !filled(col, row) || filled(col, row - 1) || potato : vy < 0;
        const b = runs.some(([from, to]) => x > from * TILE && x < to * TILE);
        step(world, flying ? { x: 0, y: 0, a: false, b: false } : { x: 1, y: 0, a, b });
        if (world.events.includes("win")) return seconds;
        if (world.events.includes("die") || world.hurt !== null)
          return `died at column ${Math.floor(x / TILE)}`;
      }
      return `stuck at column ${Math.floor(world.hero.x / TILE)}`;
    }
    const finished: unknown = expect.any(Number);
    it.each([1, 6, 12])(
      "can be walked, pressing A %i pixels early, but for the wide holes",
      (n) => {
        expect(play(n, runs)).toEqual(finished);
      },
    );
    it.each([1, 12, 24])("can be run all the way, pressing A %i pixels early", (n) => {
      expect(play(n, [[0, Infinity]])).toEqual(finished);
    });
    it.each(respawns)("can be finished from checkpoint $i", ({ world }) => {
      for (const n of [1, 6, 12]) expect(play(n, runs, structuredClone(world))).toEqual(finished);
    });
  },
);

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
