import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

/** Every context made, oldest first. */
let made: FakeContext[];
let page: { visibilityState: string; addEventListener: (_: string, listener: () => void) => void };
let listeners: (() => void)[];

class FakeContext extends EventTarget {
  state = "suspended";
  /** What a phone lock leaves behind. */
  broken: "" | "stays" | "rejects" | "frozen" = "";
  #before = 0;
  #since = 0;
  constructor() {
    super();
    made.push(this);
  }
  get currentTime() {
    const moving = this.state === "running" && !this.broken;
    return this.#before + (moving ? performance.now() - this.#since : 0) / 1000;
  }
  become(state: string) {
    this.#before = this.currentTime;
    this.#since = performance.now();
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
  async resume() {
    if (this.broken === "rejects") throw new Error("not now");
    if (!this.broken) this.become("running");
  }
  async suspend() {
    if (!this.broken) this.become("suspended");
  }
  async close() {}
}

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const show = (visible: boolean) => {
  page.visibilityState = visible ? "visible" : "hidden";
  for (const listener of listeners) listener();
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  made = [];
  listeners = [];
  page = {
    visibilityState: "visible",
    addEventListener: (_, listener) => listeners.push(listener),
  };
  vi.stubGlobal("document", page);
  vi.stubGlobal("AudioContext", FakeContext);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("runs after a press, and stops while hidden or turned off", async () => {
  const { running, toggleSound, unlock } = await import("./audio");
  expect(made).toHaveLength(0);
  unlock();
  await wait(1000);
  expect(running()).toBe(made[0]);
  show(false);
  await wait(1);
  expect(running()).toBe(null);
  show(true);
  await wait(1);
  expect(running()).toBe(made[0]);
  toggleSound();
  await wait(1);
  expect([running(), made[0].state]).toEqual([null, "suspended"]);
  show(false);
  show(true);
  unlock();
  await wait(1);
  expect(made[0].state).toBe("suspended");
  toggleSound();
  await wait(1);
  expect(running()).toBe(made[0]);
  expect(made).toHaveLength(1);
});

test.each(["stays", "rejects", "frozen"] as const)(
  "one press brings sound back when a phone lock leaves a context that %s",
  async (how) => {
    const { running, unlock } = await import("./audio");
    unlock();
    await wait(1000);
    show(false);
    await wait(10_000);
    made[0].become(how === "frozen" ? "running" : "interrupted");
    made[0].broken = how;
    show(true);
    await wait(1000);
    unlock();
    await wait(20);
    expect(made).toHaveLength(2);
    expect(running()).toBe(made[1]);
  },
);
