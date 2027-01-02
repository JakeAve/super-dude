import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { BARS, hz, LOOP_SECONDS, parse } from "./music";
import { SOUNDS } from "./sounds";
import { BEAT, CHORDS, ORDER, PARTS, STEPS } from "./tune";
import { HURT_PAUSE, WIN_PAUSE } from "./tuning";

describe("the effects", () => {
  it.each([
    "jump",
    "coin",
    "bump",
    "stomp",
    "checkpoint",
    "spring",
    "bark",
    "hurt",
    "die",
    "win",
  ] as const)("has a %s", (name) => {
    const parts = SOUNDS[name];
    expect(parts.length).toBeGreaterThan(0);
    for (const [, from, to, , length, volume] of parts)
      expect(Math.min(from, to, length, volume)).toBeGreaterThan(0);
    const ends = Math.max(...parts.map(([, , , at, length]) => at + length));
    expect(ends).toBeLessThan(name === "win" ? WIN_PAUSE : HURT_PAUSE);
  });
  it("keeps the jump the quietest", () => {
    const loudest = (name: keyof typeof SOUNDS) => Math.max(...SOUNDS[name].map((part) => part[5]));
    for (const name of Object.keys(SOUNDS) as (keyof typeof SOUNDS)[])
      expect(loudest(name)).toBeGreaterThanOrEqual(loudest("jump"));
  });
});

describe("the tune", () => {
  it.each(Object.entries(PARTS))("has whole bars and a chord for each in the %s", (_, part) => {
    const bars = parse(part.melody);
    for (const bar of bars) expect(bar).toHaveLength(STEPS);
    const chords = part.chords.split(" ");
    expect(chords).toHaveLength(bars.length);
    for (const chord of chords) expect(CHORDS).toHaveProperty(chord);
  });
  it("stays in A minor pentatonic", () => {
    const notes = [...Object.values(PARTS).map(({ melody }) => melody), ...Object.values(CHORDS)]
      .join(" ")
      .split(/[\s|]+/)
      .filter((token) => !/^[.-]?$/.test(token));
    expect(notes.length).toBeGreaterThan(100);
    for (const note of notes) expect(note).toMatch(/^[ACDEG][2-6]$/);
    expect(hz("A4")).toBe(440);
    expect(hz("C5")).toBeCloseTo(523.25, 1);
  });
  it("has a beat for each step, on strings each chord has", () => {
    for (const beat of Object.values(BEAT)) expect(beat).toHaveLength(STEPS);
    for (const { strings } of BARS)
      for (const string of BEAT.charango.replaceAll(".", "")) expect(strings[+string]).toBeTruthy();
  });
  it("has at least two parts and 30 to 60 seconds before it repeats", () => {
    expect(new Set(ORDER.map(([part]) => part)).size).toBeGreaterThan(1);
    expect(LOOP_SECONDS).toBeGreaterThan(30);
    expect(LOOP_SECONDS).toBeLessThan(60);
  });
});

describe("the choice of sound", () => {
  afterEach(() => vi.unstubAllGlobals());
  /** As after opening the page again. */
  const open = () => {
    vi.resetModules();
    return import("./audio");
  };

  it("is on at first, and is remembered", async () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    });
    const first = await open();
    expect(first.soundOn()).toBe(true);
    expect(first.toggleSound()).toBe(false);
    const second = await open();
    expect(second.soundOn()).toBe(false);
    expect(second.toggleSound()).toBe(true);
    expect((await open()).soundOn()).toBe(true);
  });
  it("still works when storage is blocked", async () => {
    vi.stubGlobal("localStorage", new Proxy({}, { get: () => expect.fail("blocked") }));
    const { soundOn, toggleSound } = await open();
    expect(soundOn()).toBe(true);
    expect(toggleSound()).toBe(false);
    expect(soundOn()).toBe(false);
  });
});
