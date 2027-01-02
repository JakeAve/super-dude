import { describe, expect, it } from "vite-plus/test";
import { HERO, HERO_LEFT, HERO_TOP } from "./art/hero";
import { type Sprite } from "./art/pixels";
import { POTATO, POTATO_LEFT, POTATO_TOP } from "./art/potato";
import { SCENERY } from "./art/scenery";
import { CHECKPOINT, GATE, GROUND, TILES } from "./art/tiles";
import { LEVELS } from "./level";
import { parseLevel } from "./sim";
import { ENEMY_H, ENEMY_W, HERO_H, HERO_W, TILE } from "./tuning";

const onTheGround = (s: Sprite) => s.p.slice(-s.w).some(Boolean);

describe("the art", () => {
  it("covers every letter of every level, and a spent block", () => {
    const drawn = new Set([...Object.keys(GROUND), ...Object.keys(TILES), "I", "G", ".", "S"]);
    expect(
      [...new Set(LEVELS.map(({ text }) => parseLevel(text).rows.join("")).join("") + "x")].filter(
        (tile) => !drawn.has(tile),
      ),
    ).toEqual([]);
    for (const { wall, cap } of Object.values(GROUND)) {
      expect([wall.w, wall.h, cap.w]).toEqual([TILE * 2, TILE * 2, TILE * 2]);
      // A gap in the top would look like something to fall through.
      expect(cap.p.slice(0, cap.w).every(Boolean)).toBe(true);
    }
    for (const s of Object.values(TILES).flat()) expect(s.w).toBe(TILE);
    expect([GATE.w, GATE.h]).toEqual([TILE * 4 + 2, TILE * 4 + 1]);
  });

  it("has frames that fit the boxes, with feet on the ground", () => {
    for (const s of Object.values(HERO).flat())
      expect([s.w, s.h]).toEqual([HERO_W + HERO_LEFT * 2, HERO_H + HERO_TOP]);
    for (const s of Object.values(POTATO).flat())
      expect([s.w, s.h]).toEqual([ENEMY_W + POTATO_LEFT * 2, ENEMY_H + POTATO_TOP]);
    const standing = [HERO.stand, HERO.run, HERO.cheer, ...Object.values(POTATO)].flat();
    expect([...standing, ...CHECKPOINT].every(onTheGround)).toBe(true);
  });

  it.each(LEVELS)(
    "stands the scenery of level %$ on flat ground, clear of everything in play",
    ({ text, scenery }) => {
      const level = parseLevel(text);
      const floor = (col: number) => level.rows.findIndex((row) => "#tr".includes(row[col] ?? "#"));
      const inTheWay = scenery.filter(([what, col]) => {
        const s = SCENERY[what];
        const top = floor(col) * TILE - s.h;
        return s.p.some((c, i) => {
          if (!c) return false;
          const [x, y] = [col * TILE + (i % s.w), top + Math.floor(i / s.w)];
          const at = Math.floor(x / TILE);
          const tile = level.rows[Math.floor(y / TILE)]?.[at] ?? ".";
          const potato = level.enemies.some(
            (enemy) =>
              x >= enemy.x && x < enemy.x + ENEMY_W && y >= enemy.y && y < enemy.y + ENEMY_H,
          );
          const animal = [...level.llamas, ...(level.dog ? [level.dog] : [])].some(
            (friend) => Math.abs(x - friend.x) < TILE * 1.5 && y >= friend.y - TILE * 2,
          );
          const checkpoint = level.checkpoints.some((c) => Math.floor(c.x / TILE) === at);
          return floor(at) !== floor(col) || !".S".includes(tile) || potato || checkpoint || animal;
        });
      });
      expect(inTheWay).toEqual([]);
    },
  );
});
