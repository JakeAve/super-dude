// Which screen is showing, and what the controls do on it. No DOM: the page draws what this says.
import { Controls, type Input } from "./input";
import { LEVELS } from "./level";
import { type Event, newWorld, parseLevel, step, type World } from "./sim";
import { LONGEST_FRAME, STEP, WIN_PAUSE } from "./tuning";

export type Screen = "title" | "play" | "pause" | "controls" | "win";
export type Choice = "start" | "resume" | "controls" | "back" | "next" | "again" | "title";

const CHOICES: Record<Screen, Choice[]> = {
  title: ["start"],
  play: [],
  pause: ["resume", "controls", "again", "title"],
  controls: ["back"],
  win: ["next", "again", "title"],
};

const load = (level: number) => newWorld(parseLevel(LEVELS[level].text));

export class Game {
  controls = new Controls();
  /** Which of LEVELS is being played. */
  level: number;
  /** The level the title screen starts: the one after the last one won, or the first again after them all. */
  reached: number;
  world: World;
  screen: Screen = "title";
  /** Which of the screen's choices is marked. */
  choice = 0;
  /** Seconds not yet stepped. Less than a step between frames. */
  #due = 0;
  #was: Input = this.controls.held;

  #hear: (events: Event[]) => void;

  /** `hear` gets what happened in each step. `reached` is where an earlier visit got to. */
  constructor(hear: (events: Event[]) => void = () => {}, reached = 0) {
    this.#hear = hear;
    this.level = this.reached = reached;
    this.world = load(reached);
  }

  get last() {
    return this.level === LEVELS.length - 1;
  }
  get choices() {
    const choices = CHOICES[this.screen];
    return this.last ? choices.filter((choice) => choice !== "next") : choices;
  }

  /** Lets go of everything, so a press never carries over from one screen to the next. */
  #show(screen: Screen) {
    this.screen = screen;
    this.choice = 0;
    this.letGo();
  }

  pick(choice: Choice) {
    if (!this.choices.includes(choice)) return;
    if (choice === "controls") return this.#show("controls");
    if (choice === "back") {
      this.#show("pause");
      this.choice = this.choices.indexOf("controls");
      return;
    }
    const level =
      choice === "next" ? this.level + 1 : choice === "title" ? this.reached : this.level;
    if (level !== this.level) this.world = load((this.level = level));
    else if (choice !== "resume") this.world = newWorld(this.world.level);
    this.#show(choice === "title" ? "title" : "play");
  }
  /** What B does: one screen back. */
  back() {
    this.pick(this.screen === "controls" ? "back" : "resume");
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
    if (now.y && now.y !== was.y)
      this.choice = (this.choice + now.y + choices.length) % choices.length;
    if (now.a && !was.a) this.pick(choices[this.choice]);
    else if (now.b && !was.b) this.back();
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
