import { cameraX, solidAt, type World } from "./sim";
import { HERO_H, HERO_W, TILE, VIEW_H, VIEW_W } from "./tuning";

const SKY = "#3f6fb5";
const GROUND = "#8a5a3c";
const GRASS = "#6fa04a";
const HERO = "#cc4030";
const FACE = "#fdf6e3";

/** The picture's size in game pixels, and how many device pixels each one takes. */
export type View = { w: number; h: number; scale: number; left: number; right: number };

/** Whole device pixels for each game pixel, as many as still show enough of the world. */
export function fit(deviceW: number, deviceH: number) {
  const scale = Math.max(1, Math.floor(Math.min(deviceW / VIEW_W, deviceH / VIEW_H)));
  return { scale, w: Math.ceil(deviceW / scale), h: Math.ceil(deviceH / scale) };
}

/** `part` is how far the moment drawn is between the last two steps. */
export function draw(
  ctx: CanvasRenderingContext2D,
  { level, hero }: World,
  { w, h, left, right }: View,
  part: number,
) {
  const x = Math.round(hero.wasX + (hero.x - hero.wasX) * part);
  const y = Math.round(hero.wasY + (hero.y - hero.wasY) * part);
  const camera = Math.round(cameraX(x, level.width, w, left, right));
  // The level sits at the bottom, and a taller screen shows more sky.
  const down = h - level.height;
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, w, h);
  for (let row = Math.floor(-down / TILE); row * TILE < level.height; row++)
    for (let col = Math.floor(camera / TILE); col * TILE < camera + w; col++) {
      if (!solidAt(level, col, row)) continue;
      const [left, top] = [col * TILE - camera, row * TILE + down];
      ctx.fillStyle = GROUND;
      ctx.fillRect(left, top, TILE, TILE);
      if (solidAt(level, col, row - 1)) continue;
      ctx.fillStyle = GRASS;
      ctx.fillRect(left, top, TILE, 3);
    }
  ctx.fillStyle = HERO;
  ctx.fillRect(x - camera, y + down, HERO_W, HERO_H);
  ctx.fillStyle = FACE;
  ctx.fillRect(x - camera + (hero.facing > 0 ? HERO_W - 5 : 1), y + down + 4, 4, 4);
}
