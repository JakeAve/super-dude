// What is being held, from keys and fingers. No DOM: the page passes in plain positions.
import { PAD_ARM, PAD_DEAD, PAD_KEEP, REACH } from "./tuning";

export type Way = -1 | 0 | 1;
/** Everything held right now. Up is -1 and left is -1. */
export type Input = { x: Way; y: Way; a: boolean; b: boolean };
export type Button = "a" | "b";
export type Point = { x: number; y: number };

const IDLE: { x: Way; y: Way } = { x: 0, y: 0 };

/**
 * Where a thumb on the pad points. From the middle, 1 is the end of an arm.
 * Left and right outlast a drift up or down, so a run never stops by accident.
 */
export function padWays({ x, y }: Point, was: Way): { x: Way; y: Way } {
  const [ax, ay] = [Math.abs(x), Math.abs(y)];
  const kept = was !== 0 && x * was > PAD_KEEP;
  const across = kept || (ax > PAD_DEAD && (ax >= ay || ax > PAD_ARM));
  return {
    x: across ? (x < 0 ? -1 : 1) : 0,
    y: ay > PAD_DEAD && ay > ax ? (y < 0 ? -1 : 1) : 0,
  };
}

/** The buttons a finger covers, which is both when it is between them. */
export const buttonsAt = (at: Point, centers: Record<Button, Point>, radius: number) =>
  (["a", "b"] as const).filter(
    (id) => Math.hypot(at.x - centers[id].x, at.y - centers[id].y) <= radius * REACH,
  );

const KEYS: Record<string, { x: Way } | { y: Way } | Button> = {
  ArrowUp: { y: -1 },
  ArrowDown: { y: 1 },
  ArrowLeft: { x: -1 },
  ArrowRight: { x: 1 },
  w: { y: -1 },
  s: { y: 1 },
  a: { x: -1 },
  d: { x: 1 },
  z: "a",
  Enter: "a",
  " ": "a",
  x: "b",
  Backspace: "b",
  Shift: "b",
};
/** Shift is B, so letters arrive as capitals while running. */
const nameOf = (key: string) => (key.length === 1 ? key.toLowerCase() : key);

export class Controls {
  #keys = new Set<string>();
  #thumb: number | null = null;
  #pad = IDLE;
  #fingers = new Map<number, Button[]>();
  /** Pressed since the last `read`, so a tap shorter than a frame still counts. */
  #tapped = new Set<Button>();

  /** False when the key does nothing here. */
  keyDown(key: string, repeat = false) {
    const does = KEYS[nameOf(key)];
    if (!does) return false;
    if (repeat) return true;
    this.#keys.add(nameOf(key));
    if (typeof does === "string") this.#tapped.add(does);
    return true;
  }
  keyUp(key: string) {
    this.#keys.delete(nameOf(key));
  }

  /** The newest thumb has the pad. */
  padDown(id: number, at: Point) {
    this.#thumb = id;
    this.#pad = padWays(at, 0);
  }
  padMove(id: number, at: Point) {
    if (id === this.#thumb) this.#pad = padWays(at, this.#pad.x);
  }
  padUp(id: number) {
    if (id !== this.#thumb) return;
    this.#thumb = null;
    this.#pad = IDLE;
  }

  fingerDown(id: number, on: Button[]) {
    this.#fingers.set(id, on);
    for (const button of on) this.#tapped.add(button);
  }
  /** Ignores a finger that was let go of by `letGo`, until it lifts and presses again. */
  fingerMove(id: number, on: Button[]) {
    if (this.#fingers.has(id)) this.fingerDown(id, on);
  }
  fingerUp(id: number) {
    this.#fingers.delete(id);
  }

  letGo() {
    this.#keys.clear();
    this.#fingers.clear();
    this.#tapped.clear();
    this.#thumb = null;
    this.#pad = IDLE;
  }

  get held(): Input {
    const input: Input = { x: 0, y: 0, a: false, b: false };
    // In the order they were pressed, so the newest direction wins.
    for (const key of this.#keys) {
      const does = KEYS[key];
      if (typeof does === "string") input[does] = true;
      else Object.assign(input, does);
    }
    for (const on of this.#fingers.values()) for (const button of on) input[button] = true;
    if (this.#pad.x) input.x = this.#pad.x;
    if (this.#pad.y) input.y = this.#pad.y;
    return input;
  }
  /** What is held, and anything tapped since the last time. Call it once for each step. */
  read(): Input {
    const input = this.held;
    for (const button of this.#tapped) input[button] = true;
    this.#tapped.clear();
    return input;
  }
}
