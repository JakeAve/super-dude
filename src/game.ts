// Which screen is showing, and what the controls do on it. No DOM: the page draws what this says.
import { Controls, type Input } from "./input";
import { LEVEL } from "./level";
import { type Event, newWorld, parseLevel, step } from "./sim";
import { LONGEST_FRAME, STEP, WIN_PAUSE } from "./tuning";

export type Screen = "title" | "play" | "pause" | "win";
export type Choice = "start" | "resume" | "again" | "title";

export const CHOICES: Record<Screen, Choice[]> = {
  title: ["start"],
  play: [],
  pause: ["resume", "again", "title"],
  win: ["again", "title"],
};

export class Game {
  controls = new Controls();
  world = newWorld(parseLevel(LEVEL));
  screen: Screen = "title";
  /** Which of the screen's choices is marked. */
  choice = 0;
  /** Seconds not yet stepped. Less than a step between frames. */
  #due = 0;
  #was: Input = this.controls.held;

  #hear: (events: Event[]) => void;

  /** `hear` gets what happened in each step. */
  constructor(hear: (events: Event[]) => void = () => {}) {
    this.#hear = hear;
  }

  /** Lets go of everything, so a press never carries over from one screen to the next. */
  #show(screen: Screen) {
    this.screen = screen;
    this.choice = 0;
    this.letGo();
  }

  pick(choice: Choice) {
    if (!CHOICES[this.screen].includes(choice)) return;
    if (choice !== "resume") this.world = newWorld(this.world.level);
    this.#show(choice === "title" ? "title" : "play");
  }
  pause() {
    if (this.screen === "play") this.#show("pause");
  }

  /** Call after anything is pressed or let go. In play only `tick` reads the controls. */
  menu() {
    const was = this.#was;
    const now = (this.#was = this.controls.held);
    const choices = CHOICES[this.screen];
    if (!choices.length) return;
    if (now.y && now.y !== was.y)
      this.choice = (this.choice + now.y + choices.length) % choices.length;
    if (now.a && !was.a) this.pick(choices[this.choice]);
    else if (now.b && !was.b) this.pick("resume");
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
    if ((this.world.won ?? 0) > WIN_PAUSE) this.#show("win");
  }
  /** How far the moment to draw is between the last two steps, from 0 to 1. */
  get part() {
    return this.#due / STEP;
  }
}

/** Minutes and seconds, such as 1:05. */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
