// The rules: no DOM, no canvas. Every number that sets the feel is in tuning.ts.
import type { Input } from "./input";
import * as tune from "./tuning";
import {
  CONDOR_NECK,
  CONDOR_W,
  ENEMY_H,
  ENEMY_W,
  HERO_H,
  HERO_W,
  LLAMA_BACK,
  LLAMA_W,
  STEP,
  TILE,
} from "./tuning";

/**
 * A grid of letters. `.` is air, `S` is where the hero stands at the start and `p` is a potato.
 * `C` is a checkpoint. It stands on level ground, where no potato walks.
 * `L` is a llama to spring off and `D` a schnauzer to befriend, both standing like `p`.
 * `V` is a condor to ride, whose back is at the top of that row, as the floor beside it is.
 * It flies right as far as the `v` after it in the row.
 * Solid: `#` village and cliff, `t` farming terrace, `r` ruin, `?` block with a coin, `x` spent block.
 * Solid only from above: `=` awning, `-` rope bridge.
 * Touched: `o` coin, `G` the way through the sun gate. `I` is the gate's stone, only for show.
 */
export type Level = {
  rows: string[];
  /** In pixels. */
  width: number;
  height: number;
  start: { x: number; y: number };
  /** Where each potato starts. The animals and they are `.` in `rows`. */
  enemies: { x: number; y: number }[];
  /** Where the hero stands at each checkpoint, from left to right. They are `.` in `rows`. */
  checkpoints: { x: number; y: number }[];
  /** `y` is the top of its back. */
  llamas: { x: number; y: number }[];
  /** `y` is the top of its back, which flies between these two left edges. */
  condors: { y: number; from: number; to: number }[];
  /** The middle of its feet. */
  dog: { x: number; y: number } | null;
  /** How many coins there are, counting those in blocks. */
  coins: number;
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
/** A grumpy potato. */
export type Enemy = {
  /** Top left corner. It never leaves the ground, so `y` stays as it is. */
  x: number;
  y: number;
  /** Where it was a step ago, for drawing in between. */
  wasX: number;
  facing: -1 | 1;
  /** False until the hero first comes near. */
  awake: boolean;
  /** Seconds since it was stomped, or null while it walks. Harmless once stomped, and soon gone. */
  squashed: number | null;
};
export type Condor = Level["condors"][number] & { x: number; wasX: number };
/** The schnauzer. `x` is its middle and `y` its feet. */
export type Dog = {
  x: number;
  y: number;
  wasX: number;
  wasY: number;
  facing: -1 | 1;
  /** It waits, then follows the hero, then goes home once it has saved him. */
  mood: "waiting" | "following" | "leaving";
  /** Seconds since it set off home. */
  gone: number;
};
export type Event =
  | "jump"
  | "coin"
  | "bump"
  | "stomp"
  | "spring"
  | "bark"
  | "checkpoint"
  | "hurt"
  | "die"
  | "win";
export type World = {
  level: Level;
  hero: Hero;
  /** The level's letters as they are now: taken coins are `.` and spent blocks are `x`. */
  tiles: string[][];
  coins: number;
  /** Seconds since the start of the level, up to the goal. Going back to a checkpoint keeps it. */
  time: number;
  enemies: Enemy[];
  condors: Condor[];
  dog: Dog | null;
  /** Coins on their way out of a block, only for show. `age` is in seconds. */
  pops: { col: number; row: number; age: number }[];
  /** Seconds since the goal was reached, or null while playing. */
  won: number | null;
  /** Seconds since a potato hurt the hero, or null while playing. Nothing moves until the restart. */
  hurt: number | null;
  /** How many checkpoints the hero has passed. */
  passed: number;
  /** What a restart brings back: the world as it was at the last checkpoint passed, or null before any. */
  saved: Pick<World, "hero" | "tiles" | "coins" | "enemies" | "dog" | "passed"> | null;
  /** What happened in the last step. */
  events: Event[];
};

export function parseLevel(text: string): Level {
  const rows = text.trim().split("\n");
  const row = rows.findIndex((line) => line.includes("S"));
  if (row < 0) throw new Error("The level has no S to start from.");
  if (rows.some((line) => line.length !== rows[0].length))
    throw new Error("The level's rows are not all the same length.");
  const heroIn = (col: number, row: number) => ({
    x: col * TILE + (TILE - HERO_W) / 2,
    y: (row + 1) * TILE - HERO_H,
  });
  /** Every place this letter stands in the grid. */
  const all = (letter: string) =>
    rows.flatMap((line, row) =>
      [...line.matchAll(new RegExp(letter, "g"))].map(({ index }) => ({ col: index, row })),
    );
  const dog = all("D").map(({ col, row }) => ({ x: (col + 0.5) * TILE, y: (row + 1) * TILE }))[0];
  return {
    rows: rows.map((line) => line.replace(/[pCLVvD]/g, ".")),
    width: rows[0].length * TILE,
    height: rows.length * TILE,
    start: heroIn(rows[row].indexOf("S"), row),
    checkpoints: rows
      .flatMap((line, row) => [...line.matchAll(/C/g)].map(({ index }) => heroIn(index, row)))
      .sort((a, b) => a.x - b.x),
    coins: text.match(/[o?]/g)?.length ?? 0,
    enemies: all("p").map(({ col, row }) => ({
      x: col * TILE + (TILE - ENEMY_W) / 2,
      y: (row + 1) * TILE - ENEMY_H,
    })),
    llamas: all("L").map(({ col, row }) => ({
      x: col * TILE,
      y: (row + 1) * TILE - LLAMA_BACK,
    })),
    condors: all("V").map(({ col, row }) => {
      const end = rows[row].indexOf("v", col);
      if (end < 0) throw new Error("A condor V has no v to fly to.");
      return { y: row * TILE, from: col * TILE, to: (end + 1) * TILE - CONDOR_W };
    }),
    dog: dog ?? null,
  };
}

/** Past either end is solid. Above and below is air. */
function solidAt(tiles: string[][], col: number, row: number) {
  return col < 0 || col >= tiles[0].length || "#tr?x".includes(tiles[row]?.[col] ?? ".");
}

const heroAt = ({ x, y }: { x: number; y: number }): Hero => ({
  x,
  y,
  wasX: x,
  wasY: y,
  vx: 0,
  vy: 0,
  facing: 1,
  grounded: true,
  coyote: 0,
  buffer: 0,
  held: false,
});

export const newWorld = (level: Level): World => ({
  level,
  hero: heroAt(level.start),
  tiles: level.rows.map((row) => row.split("")),
  coins: 0,
  time: 0,
  enemies: level.enemies.map(({ x, y }) => ({
    x,
    y,
    wasX: x,
    facing: -1,
    awake: false,
    squashed: null,
  })),
  condors: level.condors.map((condor) => ({ ...condor, x: condor.from, wasX: condor.from })),
  dog: level.dog && {
    ...level.dog,
    wasX: level.dog.x,
    wasY: level.dog.y,
    facing: -1,
    mood: "waiting",
    gone: 0,
  },
  pops: [],
  won: null,
  hurt: null,
  passed: 0,
  saved: null,
  events: [],
});

/**
 * Back to the last checkpoint, or the start, with every coin, block and potato as it was then.
 * Keeps the events for whoever reads them.
 */
function restart(world: World, held: boolean) {
  const { level, events, saved } = world;
  const time = saved ? world.time : 0;
  // A copy, as the same checkpoint may be needed again.
  Object.assign(world, newWorld(level), structuredClone(saved), { saved, time, events });
  // Still held, so a jump held until now does not start another.
  world.hero.held = held;
}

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

function jump({ hero, events }: World, { a }: Input) {
  hero.coyote = hero.grounded ? tune.COYOTE : hero.coyote - STEP;
  hero.buffer = a && !hero.held ? tune.BUFFER : hero.buffer - STEP;
  hero.held = a;
  if (hero.buffer > 0 && hero.coyote > 0) {
    hero.vy = -tune.JUMP;
    hero.coyote = hero.buffer = 0;
    hero.grounded = false;
    events.push("jump");
  }
  const gravity = hero.vy >= 0 ? tune.FALL_GRAVITY : a ? tune.RISE_GRAVITY : tune.CUT_GRAVITY;
  hero.vy = Math.min(tune.MAX_FALL, hero.vy + gravity * STEP);
}

/** The tiles the hero's box overlaps. Only touching does not count. */
function under({ x, y }: Hero) {
  const found: { col: number; row: number }[] = [];
  for (let row = Math.floor(y / TILE); row * TILE < y + HERO_H; row++)
    for (let col = Math.floor(x / TILE); col * TILE < x + HERO_W; col++) found.push({ col, row });
  return found;
}

/** The hero's head hit this row. The tile over most of it takes the hit. */
function bump(world: World, row: number) {
  const { tiles, hero, pops, events } = world;
  const middle = Math.floor((hero.x + HERO_W / 2) / TILE);
  const col = [middle, middle - 1, middle + 1].find(
    (col) => col * TILE < hero.x + HERO_W && (col + 1) * TILE > hero.x && solidAt(tiles, col, row),
  );
  if (col === undefined || tiles[row]?.[col] !== "?") return;
  tiles[row][col] = "x";
  pops.push({ col, row, age: 0 });
  events.push("bump", "coin");
  world.coins++;
}

/** One way at a time. No step is as long as a tile, so nothing is passed through. */
function move(world: World) {
  const { tiles, hero } = world;
  const solid = ({ col, row }: { col: number; row: number }) => solidAt(tiles, col, row);
  hero.x += hero.vx * STEP;
  if (under(hero).some(solid)) {
    hero.x =
      hero.vx > 0
        ? Math.floor((hero.x + HERO_W) / TILE) * TILE - HERO_W
        : Math.ceil(hero.x / TILE) * TILE;
    hero.vx = 0;
  }
  const feet = hero.y + HERO_H;
  hero.y += hero.vy * STEP;
  hero.grounded = false;
  /** An awning or a bridge holds the hero up only if his feet were above it. */
  const ledge = ({ col, row }: { col: number; row: number }) =>
    hero.vy > 0 && feet <= row * TILE && "=-".includes(tiles[row]?.[col] ?? ".");
  if (under(hero).some((at) => solid(at) || ledge(at))) {
    hero.grounded = hero.vy > 0;
    if (!hero.grounded) bump(world, Math.floor(hero.y / TILE));
    hero.y = hero.grounded
      ? Math.floor((hero.y + HERO_H) / TILE) * TILE - HERO_H
      : Math.ceil(hero.y / TILE) * TILE;
    hero.vy = 0;
  }
  if (hero.vy > 0) land(world, feet);
}

const over = (hero: Hero, x: number, w: number) => hero.x < x + w && hero.x + HERO_W > x;

/** A llama's back throws the hero up, and a condor's holds him. Only from above, as a ledge. */
function land({ hero, level, condors, events }: World, feet: number) {
  const onto = (x: number, w: number, y: number) =>
    feet <= y && hero.y + HERO_H >= y && over(hero, x, w);
  const llama = level.llamas.find(({ x, y }) => onto(x, LLAMA_W, y));
  const condor = condors.find(({ x, y }) => onto(x, CONDOR_W, y));
  if (llama) {
    hero.y = llama.y - HERO_H;
    hero.vy = -tune.SPRING;
    // So A makes it higher, and never a second jump.
    hero.coyote = hero.buffer = 0;
    events.push("spring");
  } else if (condor) {
    hero.y = condor.y - HERO_H;
    hero.vy = 0;
    hero.grounded = true;
  }
}

/**
 * A condor flies while it alone holds the hero, who cannot walk off its front on the way.
 * It waits while he is in the air over it, and else goes back.
 */
function fly({ tiles, hero, condors }: World) {
  const row = Math.floor((hero.y + HERO_H) / TILE);
  const held = under(hero).some(({ col }) => solidAt(tiles, col, row));
  for (const condor of condors) {
    const above = over(hero, condor.x, CONDOR_W) && hero.y + HERO_H <= condor.y;
    const ridden = above && hero.grounded && hero.y + HERO_H === condor.y && !held;
    if (above && !ridden) continue;
    const x = toward(condor.x, ridden ? condor.to : condor.from, tune.CONDOR_FLY * STEP);
    if (ridden) {
      const carried = x - condor.x;
      hero.x += carried;
      // Holding right is what a player does, and should not drop him in the gorge.
      // One who landed further forward stays there, and goes no further.
      const front = Math.max(x + CONDOR_NECK - HERO_W, hero.wasX + carried);
      if (x !== condor.to) hero.x = Math.min(hero.x, front);
    }
    condor.x = x;
  }
}

/** The schnauzer joins whoever touches it, and trots along a little behind. */
function trot({ hero, dog, events }: World) {
  if (!dog) return;
  if (dog.mood === "waiting") {
    const met =
      over(hero, dog.x - TILE / 2, TILE) && hero.y < dog.y && hero.y + HERO_H > dog.y - TILE;
    if (met) {
      dog.mood = "following";
      events.push("bark");
    }
  } else if (dog.mood === "following") {
    const x = hero.x + HERO_W / 2 - hero.facing * tune.DOG_BEHIND;
    if (Math.abs(x - dog.x) > 1) dog.facing = x > dog.x ? 1 : -1;
    dog.x += (x - dog.x) * tune.DOG_KEEN * STEP;
    dog.y += (hero.y + HERO_H - dog.y) * tune.DOG_KEEN * STEP;
  } else {
    dog.gone += STEP;
    dog.facing = -1;
    dog.x -= tune.RUN * STEP;
  }
}

/** Takes the coins the hero touches, and notices the goal. */
function touch(world: World) {
  for (const { col, row } of under(world.hero)) {
    const tile = world.tiles[row]?.[col];
    if (tile === "o") {
      world.tiles[row][col] = ".";
      world.coins++;
      world.events.push("coin");
    } else if (tile === "G" && world.won === null) {
      world.won = 0;
      world.events.push("win");
    }
  }
}

/** Notices a checkpoint the hero has come level with, at any height. Going back changes nothing. */
function check(world: World) {
  const { level, hero, tiles, coins, enemies, dog } = world;
  const passed = level.checkpoints.filter(({ x }) => hero.x >= x).length;
  if (passed <= world.passed) return;
  world.passed = passed;
  world.events.push("checkpoint");
  const back = heroAt(level.checkpoints[passed - 1]);
  world.saved = structuredClone({ hero: back, tiles, coins, enemies, dog, passed });
}

/** Potatoes walk, and turn where there is a wall or no more floor. */
function walk({ tiles, hero, enemies }: World) {
  for (const enemy of enemies) {
    if (enemy.squashed !== null) {
      enemy.squashed += STEP;
      continue;
    }
    enemy.awake ||= Math.abs(hero.x - enemy.x) < tune.WAKE;
    if (!enemy.awake) continue;
    const x = enemy.x + enemy.facing * tune.ENEMY_WALK * STEP;
    const col = Math.floor((enemy.facing > 0 ? x + ENEMY_W : x) / TILE);
    const row = Math.floor(enemy.y / TILE);
    const floor = solidAt(tiles, col, row + 1) || "=-".includes(tiles[row + 1]?.[col] ?? ".");
    if (solidAt(tiles, col, row) || !floor) enemy.facing = enemy.facing > 0 ? -1 : 1;
    else enemy.x = x;
  }
}

/** Falling onto the upper part of a potato stomps it. Meeting one lower down hurts. */
function meet(world: World) {
  const { hero, enemies, events } = world;
  const met = enemies.filter(
    ({ x, y, squashed }) =>
      squashed === null &&
      hero.x < x + ENEMY_W &&
      hero.x + HERO_W > x &&
      hero.y < y + ENEMY_H &&
      hero.y + HERO_H > y,
  );
  const above = ({ y }: Enemy) => hero.wasY + HERO_H <= y + tune.STOMP_DEPTH;
  const stomped = hero.y > hero.wasY ? met.filter(above) : [];
  if (stomped.length) {
    for (const enemy of stomped) {
      enemy.squashed = 0;
      events.push("stomp");
    }
    hero.vy = -tune.BOUNCE;
    // So A makes the bounce higher, and never a second jump.
    hero.coyote = 0;
    return;
  }
  // Rising with the feet still above one is harmless: a late jump, or a bounce off its neighbor.
  const deep = ({ x }: Enemy) =>
    hero.x < x + ENEMY_W - tune.GRAZE && hero.x + HERO_W > x + tune.GRAZE;
  const bites = met.filter((enemy) => !above(enemy) && deep(enemy));
  if (!bites.length) return;
  const { dog } = world;
  if (dog?.mood === "following") {
    // The schnauzer sees this one off, and has then done its part.
    for (const enemy of bites) enemy.squashed = 0;
    dog.mood = "leaving";
    events.push("bark");
  } else {
    world.hurt = 0;
    events.push("hurt");
  }
}

const NOTHING: Input = { x: 0, y: 0, a: false, b: false };

/** Moves the world on by STEP seconds. Read `world.events` after every step, not every frame. */
export function step(world: World, input: Input) {
  const { level, hero } = world;
  world.events = [];
  hero.wasX = hero.x;
  hero.wasY = hero.y;
  for (const enemy of world.enemies) enemy.wasX = enemy.x;
  for (const condor of world.condors) condor.wasX = condor.x;
  if (world.dog) [world.dog.wasX, world.dog.wasY] = [world.dog.x, world.dog.y];
  if (world.hurt !== null) {
    world.hurt += STEP;
    if (world.hurt > tune.HURT_PAUSE) restart(world, input.a);
    return;
  }
  if (world.won === null) world.time += STEP;
  else world.won += STEP;
  const given = world.won === null ? input : NOTHING;
  for (const pop of world.pops) pop.age += STEP;
  world.pops = world.pops.filter((pop) => pop.age < tune.POP);
  // First, so the step that takes off already keeps its speed like the rest of the air.
  jump(world, given);
  steer(hero, given);
  move(world);
  fly(world);
  trot(world);
  walk(world);
  world.enemies = world.enemies.filter(({ squashed }) => (squashed ?? 0) < tune.SQUASH);
  touch(world);
  if (world.won === null) meet(world);
  check(world);
  if (hero.y > level.height) {
    world.events.push("die");
    restart(world, input.a);
  }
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
