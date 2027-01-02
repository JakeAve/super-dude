import { describe, expect, it } from "vite-plus/test";
import { clock, Game } from "./game";
import { LEVELS } from "./level";
import type { Event } from "./sim";
import { TILE, WIN_PAUSE } from "./tuning";

/** What happened, and a game on its title screen. */
function open(reached = 0) {
  const heard: Event[] = [];
  return { heard, game: new Game((events) => heard.push(...events), reached) };
}
function playing(reached = 0) {
  const all = open(reached);
  all.game.pick("start");
  return all;
}
function wait(game: Game, seconds: number) {
  for (let t = 0; t < seconds; t += 1 / 60) game.tick(1 / 60);
}
function press(game: Game, key: string) {
  game.controls.keyDown(key);
  game.menu();
}
function tap(game: Game, key: string) {
  press(game, key);
  game.controls.keyUp(key);
  game.menu();
}

function enterGate(game: Game) {
  const { rows } = game.world.level;
  const row = rows.findLastIndex((line) => line.includes("G"));
  Object.assign(game.world.hero, { x: rows[row].indexOf("G") * TILE, y: row * TILE - 8 });
}
function win(game: Game) {
  enterGate(game);
  wait(game, WIN_PAUSE + 0.5);
  expect(game.screen).toBe("win");
}
const text = (game: Game) => game.world.level.rows.join("\n");
const LAST = LEVELS.length - 1;

describe("the title", () => {
  it("waits, and then the press that starts does not jump", () => {
    for (const key of ["Enter", " ", "z"]) {
      const { game, heard } = open();
      wait(game, 1);
      expect(game.world.time).toBe(0);
      press(game, key);
      expect(game.screen).toBe("play");
      // Still held, so the keyboard repeats it.
      game.controls.keyDown(key, true);
      wait(game, 0.5);
      expect(heard).toEqual([]);
      game.controls.keyUp(key);
      press(game, key);
      wait(game, 0.1);
      expect(heard).toEqual(["jump"]);
    }
  });

  it("does not jump for a finger on A either", () => {
    const { game, heard } = open();
    game.controls.fingerDown(1, ["a"]);
    game.menu();
    expect(game.screen).toBe("play");
    game.controls.fingerMove(1, ["a"]);
    wait(game, 0.5);
    expect(heard).toEqual([]);
  });
});

describe("a pause", () => {
  it("freezes the world and its clock, and lets go of everything", () => {
    const { game } = playing();
    press(game, "ArrowRight");
    wait(game, 0.5);
    const { x } = game.world.hero;
    game.pause();
    const before = structuredClone(game.world);
    const { part } = game;
    wait(game, 5);
    expect(game.world).toEqual(before);
    expect(game.part).toBe(part);
    expect(game.controls.held.x).toBe(0);

    game.pick("resume");
    wait(game, 1);
    expect(game.world.hero.x - x).toBeLessThan(TILE);
    expect(game.world.hero.vx).toBe(0);
  });

  it("is worked with up, down, A and B", () => {
    const { game } = playing();
    wait(game, 0.5);
    game.pause();
    tap(game, "ArrowDown");
    expect(game.choice).toBe(1);
    tap(game, "ArrowUp");
    tap(game, "ArrowUp");
    expect(game.choice).toBe(3);
    tap(game, "x");
    expect(game.screen).toBe("play");
    expect(game.world.time).toBeGreaterThan(0.4);

    game.pause();
    tap(game, "ArrowDown");
    tap(game, "ArrowDown");
    tap(game, "Enter");
    expect(game.screen).toBe("play");
    expect(game.world.time).toBe(0);

    game.pause();
    tap(game, "ArrowUp");
    tap(game, "Enter");
    expect(game.screen).toBe("title");
  });

  it("shows the controls, and B goes back without losing the place", () => {
    const { game } = playing();
    wait(game, 0.5);
    const { time } = game.world;
    game.pause();
    tap(game, "ArrowDown");
    tap(game, "Enter");
    expect(game.screen).toBe("controls");
    wait(game, 1);
    tap(game, "x");
    expect([game.screen, game.choices[game.choice]]).toEqual(["pause", "controls"]);
    tap(game, "Enter");
    tap(game, "Enter");
    expect(game.screen).toBe("pause");
    game.back();
    expect([game.screen, game.world.time]).toEqual(["play", time]);
  });

  it("happens only in play", () => {
    const { game } = open();
    game.pause();
    expect(game.screen).toBe("title");
  });
});

describe("checkpoints", () => {
  it("are forgotten by every choice but resuming", () => {
    for (const choice of ["resume", "again", "title", "next"] as const) {
      const { game } = playing();
      game.world.hero.x = game.world.level.checkpoints[0].x;
      wait(game, 0.1);
      expect(game.world.passed).toBe(1);
      if (choice === "next") win(game);
      else game.pause();
      game.pick(choice);
      expect([game.world.passed, game.world.saved === null]).toEqual(
        choice === "resume" ? [1, false] : [0, true],
      );
    }
  });
});

describe("a win", () => {
  it("shows after the cheer, with the results, and waits for the player", () => {
    const { game, heard } = playing();
    const { rows } = game.world.level;
    const row = rows.findLastIndex((line) => line.includes("G"));
    wait(game, 1);
    game.world.hero.x = rows[row].indexOf("G") * TILE - 40;
    game.world.hero.y = row * TILE - 8;
    game.world.coins = 7;
    press(game, "ArrowRight");
    wait(game, 1);
    expect(heard).toContain("win");
    expect(game.screen).toBe("play");
    // Held since before the screen came up, so it picks nothing.
    press(game, "Enter");
    wait(game, WIN_PAUSE);
    expect(game.screen).toBe("win");
    const { time, coins, level } = game.world;
    wait(game, 10);
    game.menu();
    expect(game.screen).toBe("win");
    expect(game.world.time).toBe(time);
    expect(time).toBeGreaterThan(1);
    expect(time).toBeLessThan(2);
    expect(coins).toBeGreaterThanOrEqual(7);
    expect(level.coins).toBe(rows.join("").match(/[o?]/g)!.length);

    game.controls.keyUp("Enter");
    tap(game, "Enter");
    expect(game.screen).toBe("play");
    expect([game.world.coins, game.world.time]).toEqual([0, 0]);
  });

  it("leads to the next level, which the title screen then starts too", () => {
    const { game } = playing();
    const first = text(game);
    win(game);
    expect([game.level, game.reached]).toEqual([0, 1]);
    game.pick("again");
    expect([game.level, text(game)]).toEqual([0, first]);
    win(game);
    game.pick("next");
    expect([game.screen, game.level, game.world.time]).toEqual(["play", 1, 0]);
    expect(text(game)).not.toBe(first);

    const { game: other } = playing();
    win(other);
    other.pick("title");
    other.pick("start");
    expect([other.level, text(other)]).toEqual([1, text(game)]);
  });

  it("counts even if the player leaves during the cheer", () => {
    const { game } = playing();
    enterGate(game);
    wait(game, 0.2);
    game.pause();
    expect([game.screen, game.reached]).toEqual(["pause", 1]);
    game.pick("title");
    expect(game.level).toBe(1);
  });

  it("of the last level has no next one, and the title screen starts from the first again", () => {
    const { game } = playing(LAST);
    expect(game.level).toBe(LAST);
    win(game);
    expect(game.choices).toEqual(["again", "title"]);
    game.pick("next");
    expect(game.screen).toBe("win");
    game.pick("title");
    expect([game.level, text(game)]).toEqual([0, text(open().game)]);
  });

  it("gives the time in minutes and seconds", () => {
    expect([0, 9.9, 65, 600].map(clock)).toEqual(["0:00", "0:09", "1:05", "10:00"]);
  });
});
