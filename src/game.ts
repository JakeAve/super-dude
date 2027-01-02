// Which screen is showing, and what the controls do on it. No DOM: the page draws what this says.
import { Controls, type Input } from "./input";
import { LEVELS } from "./level";
import { type Event, newWorld, parseLevel, step, type World } from "./sim";
import { LONGEST_FRAME, STEP, WIN_PAUSE } from "./tuning";

export type Screen = "title" | "play" | "pause" | "controls" | "levels" | "win";
export type Command =
  | "start"
  | "resume"
  | "controls"
  | "levels"
  | "back"
  | "next"
  | "again"
  | "title";
/** A number picks that one of LEVELS. */
export type Choice = Command | number;

const CHOICES: Record<Screen, Choice[]> = {
  title: ["start", "levels"],
  play: [],
  pause: ["resume", "controls", "levels", "again", "title"],
  controls: ["back"],
  // After a number for each level that is unlocked.
  levels: ["back"],
  win: ["next", "again", "title"],
};

/** How many levels are in a row of the pick. */
export const ACROSS = 5;

const load = (level: number) => newWorld(parseLevel(LEVELS[level].text));

export class Game {
  controls = new Controls();
  /** Which of LEVELS is being played. */
  level: number;
  /** The level the title screen starts: the one after the last one won, or the first again after them all. */
  reached: number;
  /** The furthest of LEVELS that may be picked. Never goes back. */
  unlocked: number;
  world: World;
  screen: Screen = "title";
  /** Which of the screen's choices is marked. */
  choice = 0;
  /** Seconds not yet stepped. Less than a step between frames. */
  #due = 0;
  #was: Input = this.controls.held;
  /** The screen that controls or levels was opened from, which Back returns to. */
  #from: Screen = "title";

  #hear: (events: Event[]) => void;

  /** `hear` gets what happened in each step. The levels are where earlier visits got to. */
  constructor(hear: (events: Event[]) => void = () => {}, reached = 0, unlocked = reached) {
    this.#hear = hear;
    this.level = this.reached = reached;
    this.unlocked = unlocked;
    this.world = load(reached);
  }

  get last() {
    return this.level === LEVELS.length - 1;
  }
  get choices(): Choice[] {
    const choices: Choice[] =
      this.screen === "levels"
        ? [...Array(this.unlocked + 1).keys(), ...CHOICES.levels]
        : CHOICES[this.screen];
    return this.last ? choices.filter((choice) => choice !== "next") : choices;
  }

  /** Whether a level is stopped part way. */
  get paused() {
    return (
      this.screen === "pause" ||
      this.screen === "controls" ||
      (this.screen === "levels" && this.#from === "pause")
    );
  }

  /** Lets go of everything, so a press never carries over from one screen to the next. */
  #show(screen: Screen) {
    this.screen = screen;
    this.choice = 0;
    this.letGo();
  }

  pick(choice: Choice) {
    if (!this.choices.includes(choice)) return;
    if (choice === "controls" || choice === "levels") {
      this.#from = this.screen;
      this.#show(choice);
      if (choice === "levels") this.choice = Math.min(this.level, this.unlocked);
      return;
    }
    if (choice === "back") {
      const opened = this.screen as Command;
      this.#show(this.#from);
      this.choice = this.choices.indexOf(opened);
      return;
    }
    const picked = typeof choice === "number";
    const level = picked
      ? choice
      : choice === "next"
        ? this.level + 1
        : choice === "title"
          ? this.reached
          : this.level;
    if (picked || level !== this.level) this.world = load((this.level = level));
    else if (choice !== "resume") this.world = newWorld(this.world.level);
    this.#show(choice === "title" ? "title" : "play");
  }
  /** What B does: one screen back. */
  back() {
    this.pick(this.screen === "controls" || this.screen === "levels" ? "back" : "resume");
  }
  pause() {
    if (this.screen === "play") this.#show("pause");
  }

  /** Call after anything is pressed or let go. In play only `tick` reads the controls. */
  menu() {
    const was = this.#was;
    const now = (this.#was = this.controls.held);
    const { choices } = this;
    if (!choices.length) return;
    const x = now.x !== was.x ? now.x : 0;
    const y = now.y !== was.y ? now.y : 0;
    if (this.screen === "levels") this.#walk(x, y);
    else {
      // Across only where buttons are side by side, as a held → must not move the mark elsewhere.
      const move = y || (this.screen === "pause" ? x : 0);
      this.choice = (this.choice + move + choices.length) % choices.length;
    }
    if (now.a && !was.a) this.pick(choices[this.choice]);
    else if (now.b && !was.b) this.back();
  }
  /** Around the levels, which are in rows, with Back under them. */
  #walk(x: number, y: number) {
    const back = this.unlocked + 1;
    if (x) this.choice = (this.choice + x + back + 1) % (back + 1);
    else if (y > 0) this.choice = this.choice + ACROSS < back ? this.choice + ACROSS : back;
    else if (y < 0 && this.choice === back) this.choice = back - 1;
    else if (y < 0 && this.choice >= ACROSS) this.choice -= ACROSS;
  }
  letGo() {
    this.controls.letGo();
    this.#was = this.controls.held;
  }

  /** Moves the world on, in play only. */
  tick(seconds: number) {
    if (this.screen !== "play") return;
    this.#due += Math.min(LONGEST_FRAME, Math.max(0, seconds));
    for (; this.#due >= STEP; this.#due -= STEP) {
      step(this.world, this.controls.read());
      this.#hear(this.world.events);
    }
    if (this.world.won === null) return;
    // Now, not after the cheer, so leaving during it does not lose the win.
    this.reached = (this.level + 1) % LEVELS.length;
    this.unlocked = Math.max(this.unlocked, Math.min(this.level + 1, LEVELS.length - 1));
    if (this.world.won > WIN_PAUSE) this.#show("win");
  }
  /** How far the moment to draw is between the last two steps, from 0 to 1. */
  get part() {
    return this.#due / STEP;
  }
}

/** Minutes and seconds, such as 1:05. */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
