import { CONDOR, CONDOR_TOP, DOG, DOG_H, DOG_W, LLAMA, LLAMA_LEFT, LLAMA_TOP } from "./art/animals";
import { makeBackdrop } from "./art/backdrop";
import { HERO, HERO_LEFT, HERO_TOP } from "./art/hero";
import { blit, canvasOf, flip, INK, tint, type Sprite } from "./art/pixels";
import { POTATO, POTATO_LEFT, POTATO_TOP } from "./art/potato";
import { POLE, SCENERY } from "./art/scenery";
import { TITLE } from "./art/title";
import { CHECKPOINT, GATE, GROUND, SHADE, TILES } from "./art/tiles";
import type { Stage } from "./level";
import { cameraX, type World } from "./sim";
import { DOG_GOES, HERO_H, HERO_W, POP, POP_RISE, TILE, VIEW_H, VIEW_W } from "./tuning";

/** How far the hero and a potato go in each frame of their walk. */
const STRIDE = 8;
const WADDLE = 5;
/** Coin frames a second. */
const SPIN = 8;

const solid = (tile: string | undefined) => tile !== undefined && "#tr".includes(tile);
const walls = Object.fromEntries(
  Object.entries(GROUND).map(([name, { wall }]) => [name, SHADE.map((t) => tint(wall, INK, t))]),
);
const flipped = new WeakMap<Sprite, Sprite>();
/** The sprite, which faces right, facing the way asked for. */
function facing(s: Sprite, way: -1 | 1) {
  if (way > 0) return s;
  if (!flipped.has(s)) flipped.set(s, flip(s));
  return flipped.get(s)!;
}
const frame = (frames: Sprite[], n: number) =>
  frames[((Math.floor(n) % frames.length) + frames.length) % frames.length];

/** Only the level being drawn has one, as each is a big picture. */
let backdrop: ReturnType<typeof makeBackdrop>;
let behind: Stage | undefined;

/** Which of his frames the hero is in, `x` being how far along he is. */
function heroFrame({ hero, hurt, won }: World, x: number) {
  if (hurt !== null) return HERO.hurt[0];
  if (!hero.grounded) return hero.vy < 0 ? HERO.jump[0] : HERO.fall[0];
  if (hero.vx) return frame(HERO.run, (x * hero.facing) / STRIDE);
  return won === null ? HERO.stand[0] : HERO.cheer[0];
}

/** The picture's size in game pixels, and how many device pixels each one takes. */
export type View = { w: number; h: number; scale: number; left: number; right: number };

/** Whole device pixels for each game pixel, as many as still show enough of the world. */
export function fit(deviceW: number, deviceH: number) {
  const scale = Math.max(1, Math.floor(Math.min(deviceW / VIEW_W, deviceH / VIEW_H)));
  return { scale, w: Math.ceil(deviceW / scale), h: Math.ceil(deviceH / scale) };
}

/** `part` is how far the moment drawn is between the last two steps. `time`, in seconds, turns the coins. */
export function draw(
  ctx: CanvasRenderingContext2D,
  stage: Stage,
  world: World,
  { w, h, left, right }: View,
  part: number,
  time: number,
) {
  const { level, hero, tiles, pops, enemies, passed, condors, dog } = world;
  const x = Math.round(hero.wasX + (hero.x - hero.wasX) * part);
  const y = Math.round(hero.wasY + (hero.y - hero.wasY) * part);
  const camera = Math.round(cameraX(x, level.width, w, left, right));
  // The level sits at the bottom, and a taller screen shows more sky.
  const down = h - level.height;
  const cols = tiles[0].length;
  // The ground carries on past both ends, where the controls are.
  const tileAt = (col: number, row: number) => {
    const inside = Math.max(0, Math.min(cols - 1, col));
    const tile = tiles[row]?.[inside];
    return col === inside || solid(tile) ? tile : ".";
  };
  const seen = { from: Math.floor(camera / TILE), to: Math.ceil((camera + w) / TILE) };

  const [terraces, gorge, ruins] = stage.starts;
  if (behind !== stage)
    backdrop = makeBackdrop([terraces * TILE, gorge * TILE, ruins * TILE], level.width);
  behind = stage;
  backdrop(ctx, camera, down, w, time);

  for (const [what, col] of stage.scenery) {
    const s = SCENERY[what];
    const at = col * TILE - camera;
    if (at > w || at + s.w < 0) continue;
    blit(ctx, s, at, tiles.findIndex((row) => solid(row[col])) * TILE - s.h + down);
  }

  const gate = tiles.findIndex((row) => row.includes("I"));
  if (gate >= 0)
    blit(ctx, GATE, tiles[gate].indexOf("I") * TILE - camera - 1, gate * TILE + down - 1);
  for (let row = 0; row < tiles.length; row++)
    for (let col = seen.from; col < seen.to; col++) {
      const tile = tileAt(col, row);
      const [left, top] = [col * TILE - camera, row * TILE + down];
      if (solid(tile)) {
        const look = tile === "#" && col >= gorge ? "cliff" : tile;
        const deep = Math.max(0, row - tiles.length + SHADE.length);
        const [sx, sy] = [(col & 1) * TILE, (row & 1) * TILE];
        ctx.drawImage(canvasOf(walls[look][deep]), sx, sy, TILE, TILE, left, top, TILE, TILE);
        const { cap } = GROUND[look];
        if (!solid(tileAt(col, row - 1)))
          ctx.drawImage(canvasOf(cap), sx, 0, TILE, cap.h, left, top, TILE, cap.h);
        ctx.fillStyle = INK;
        if (!solid(tileAt(col - 1, row))) ctx.fillRect(left, top, 1, TILE);
        if (!solid(tileAt(col + 1, row))) ctx.fillRect(left + TILE - 1, top, 1, TILE);
      } else if (tile === "=" && (tileAt(col - 1, row) !== "=" || tileAt(col + 1, row) !== "=")) {
        let foot = row + 1;
        while (foot < tiles.length && !solid(tileAt(col, foot))) foot++;
        ctx.fillStyle = POLE;
        const inset = tileAt(col - 1, row) === "=" ? TILE - 4 : 2;
        ctx.fillRect(left + inset, top, 2, (foot - row) * TILE);
      }
      const frames = TILES[tile as keyof typeof TILES];
      // Coins turn one after another, like a wave.
      if (frames) blit(ctx, frame(frames, time * SPIN + col), left, top);
    }

  level.checkpoints.forEach(({ x, y }, i) => {
    const s = CHECKPOINT[i < passed ? 1 : 0];
    const left = Math.round(x + (HERO_W - s.w) / 2);
    blit(ctx, s, left - camera, y + HERO_H - s.h + down);
  });
  const between = (was: number, is: number) => Math.round(was + (is - was) * part);
  for (const llama of level.llamas)
    blit(ctx, LLAMA, llama.x - camera - LLAMA_LEFT, llama.y + down - LLAMA_TOP);
  for (const condor of condors) {
    const at = between(condor.wasX, condor.x);
    // It beats its wings as it goes, and soars when it waits.
    const s = frame(CONDOR, condor.x === condor.wasX ? time * 2 : time * 6);
    blit(ctx, s, at - camera, condor.y + down - CONDOR_TOP);
  }
  for (const { col, row, age } of pops) {
    const rise = Math.round((age / POP) * POP_RISE);
    blit(ctx, frame(TILES.o, time * SPIN * 2), col * TILE - camera, (row - 1) * TILE + down - rise);
  }
  for (const enemy of enemies) {
    const at = Math.round(enemy.wasX + (enemy.x - enemy.wasX) * part);
    const s = enemy.squashed === null ? frame(POTATO.walk, at / WADDLE) : POTATO.squashed[0];
    blit(ctx, facing(s, enemy.facing), at - camera - POTATO_LEFT, enemy.y + down - POTATO_TOP);
  }
  if (dog && dog.gone < DOG_GOES) {
    const at = between(dog.wasX, dog.x);
    const still = dog.x === dog.wasX || Math.abs(dog.x - dog.wasX) < 0.1;
    const s =
      dog.mood === "waiting" ? DOG.sit[0] : still ? DOG.run[0] : frame(DOG.run, at / WADDLE);
    blit(
      ctx,
      facing(s, dog.facing),
      at - camera - DOG_W / 2,
      between(dog.wasY, dog.y) + down - DOG_H,
    );
  }
  const s = facing(heroFrame(world, x), hero.facing);
  blit(ctx, s, x - camera - HERO_LEFT, y + down - HERO_TOP);
}

/** The name of the game, over the sky. */
export function drawTitle(ctx: CanvasRenderingContext2D, { w, h }: View) {
  blit(ctx, TITLE, Math.round((w - TITLE.w) / 2), Math.round((h - TITLE.h) * 0.12));
}
