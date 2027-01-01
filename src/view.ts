import { cameraX, type World } from "./sim";
import { ENEMY_H, ENEMY_W, HERO_H, HERO_W, POP, POP_RISE, TILE, VIEW_H, VIEW_W } from "./tuning";

const SKY = "#3f6fb5";
const COIN = "#ffd75e";
/** Each letter's color, then its top edge's. `low` is how much of the tile it fills. */
const TILES: Record<string, { body: string; top: string; low?: number }> = {
  "#": { body: "#8a5a3c", top: "#c98a5a" },
  t: { body: "#7d6a45", top: "#6fa04a" },
  r: { body: "#77736b", top: "#b5afa2" },
  "?": { body: "#d98a1f", top: "#ffd75e" },
  x: { body: "#6b5138", top: "#8a6a4a" },
  "=": { body: "#b03a6a", top: "#f08ab0", low: 6 },
  "-": { body: "#6b4a2a", top: "#d9b070", low: 6 },
  I: { body: "#a39b88", top: "#cfc7b2" },
  G: { body: "#ffe9a0", top: "#ffe9a0" },
};
const HERO = "#cc4030";
const FACE = "#fdf6e3";
const POTATO = "#b98a4e";
const FROWN = "#3a2410";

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
  { level, hero, tiles, pops, enemies, hurt }: World,
  { w, h, left, right }: View,
  part: number,
) {
  const x = Math.round(hero.wasX + (hero.x - hero.wasX) * part);
  const y = Math.round(hero.wasY + (hero.y - hero.wasY) * part);
  const camera = Math.round(cameraX(x, level.width, w, left, right));
  // The level sits at the bottom, and a taller screen shows more sky.
  const down = h - level.height;
  const coin = (left: number, top: number) => {
    ctx.fillStyle = COIN;
    ctx.fillRect(left + 4, top + 3, 8, 10);
  };
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, w, h);
  for (let row = Math.floor(-down / TILE); row * TILE < level.height; row++)
    for (let col = Math.floor(camera / TILE); col * TILE < camera + w; col++) {
      const tile = tiles[row]?.[col];
      const [left, top] = [col * TILE - camera, row * TILE + down];
      if (tile === "o") coin(left, top);
      const look = TILES[tile];
      if (!look) continue;
      ctx.fillStyle = look.body;
      ctx.fillRect(left, top, TILE, look.low ?? TILE);
      if (tiles[row - 1]?.[col] === tile) continue;
      ctx.fillStyle = look.top;
      ctx.fillRect(left, top, TILE, 3);
    }
  for (const { col, row, age } of pops)
    coin(col * TILE - camera, (row - 1) * TILE + down - Math.round((age / POP) * POP_RISE));
  for (const enemy of enemies) {
    const left = Math.round(enemy.wasX + (enemy.x - enemy.wasX) * part) - camera;
    const high = enemy.squashed === null ? ENEMY_H : 5;
    const top = enemy.y + ENEMY_H - high + down;
    ctx.fillStyle = POTATO;
    ctx.fillRect(left, top, ENEMY_W, high);
    ctx.fillStyle = FROWN;
    const eye = left + (enemy.facing > 0 ? 5 : 2);
    ctx.fillRect(eye, top + 2, 2, 2);
    ctx.fillRect(eye + 5, top + 2, 2, 2);
    if (enemy.squashed === null) ctx.fillRect(eye, top + 8, 7, 2);
  }
  ctx.fillStyle = hurt === null ? HERO : FROWN;
  ctx.fillRect(x - camera, y + down, HERO_W, HERO_H);
  ctx.fillStyle = FACE;
  ctx.fillRect(x - camera + (hero.facing > 0 ? HERO_W - 5 : 1), y + down + 4, 4, 4);
}
