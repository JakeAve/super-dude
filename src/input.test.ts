import { describe, expect, it } from "vite-plus/test";
import { buttonsAt, Controls, padWays } from "./input";

// As on the page: 68 across, 12 apart, A 16 higher.
const CENTERS = { b: { x: 34, y: 50 }, a: { x: 114, y: 34 } };
const at = (x: number, y: number) => buttonsAt({ x, y }, CENTERS, 34);
const IDLE = { x: 0, y: 0, a: false, b: false };

describe("the pad", () => {
  it("reaches all four directions from the middle", () => {
    expect(padWays({ x: 0.7, y: 0.1 }, 0)).toEqual({ x: 1, y: 0 });
    expect(padWays({ x: -0.7, y: 0.1 }, 0)).toEqual({ x: -1, y: 0 });
    expect(padWays({ x: 0.2, y: -0.7 }, 0)).toEqual({ x: 0, y: -1 });
    expect(padWays({ x: -0.2, y: 0.7 }, 0)).toEqual({ x: 0, y: 1 });
    expect(padWays({ x: 0.1, y: -0.1 }, 0)).toEqual({ x: 0, y: 0 });
  });

  it("keeps running while the thumb drifts up or down", () => {
    const pad = new Controls();
    pad.padDown(1, { x: 0.7, y: 0 });
    for (const y of [-0.5, -1.4, 0.5, 1.4]) {
      pad.padMove(1, { x: 0.15, y });
      expect(pad.held.x).toBe(1);
    }
  });

  it("still gets from right to up, and straight to left", () => {
    expect(padWays({ x: 0.02, y: -0.7 }, 1)).toEqual({ x: 0, y: -1 });
    expect(padWays({ x: -0.3, y: 0 }, 1)).toEqual({ x: -1, y: 0 });
  });
});

describe("A and B", () => {
  it("presses one in its middle, both in between, none far away", () => {
    expect(at(34, 50)).toEqual(["b"]);
    expect(at(114, 34)).toEqual(["a"]);
    expect(at(74, 42)).toEqual(["a", "b"]);
    expect(at(200, 120)).toEqual([]);
  });

  it("rolls one thumb from B over both to A, and lets go of each as it leaves", () => {
    const controls = new Controls();
    const rolled = [34, 74, 114].map((x, i) => {
      if (i) controls.fingerMove(1, at(x, 42));
      else controls.fingerDown(1, at(x, 42));
      const { a, b } = controls.held;
      return { a, b };
    });
    expect(rolled).toEqual([
      { a: false, b: true },
      { a: true, b: true },
      { a: true, b: false },
    ]);
    controls.fingerUp(1);
    expect(controls.held).toEqual(IDLE);
  });
});

describe("everything held", () => {
  it("holds the pad, B and A with three fingers and lifts each alone", () => {
    const controls = new Controls();
    controls.padDown(1, { x: 0.7, y: 0 });
    controls.fingerDown(2, ["b"]);
    controls.fingerDown(3, ["a"]);
    expect(controls.held).toEqual({ x: 1, y: 0, a: true, b: true });
    controls.fingerUp(3);
    // The browser reports a lost pointer after a lifted one.
    controls.fingerUp(3);
    expect(controls.held).toEqual({ x: 1, y: 0, a: false, b: true });
    controls.padUp(1);
    expect(controls.held).toEqual({ ...IDLE, b: true });
  });

  it("lets go of everything, and a finger still down stays let go", () => {
    const controls = new Controls();
    controls.padDown(1, { x: 0.7, y: 0 });
    controls.fingerDown(2, ["a", "b"]);
    controls.keyDown("ArrowUp");
    controls.letGo();
    controls.padMove(1, { x: 0.8, y: 0 });
    controls.fingerMove(2, ["a"]);
    expect(controls.read()).toEqual(IDLE);
  });

  it("counts a tap that ends before it is read, once", () => {
    const controls = new Controls();
    controls.fingerDown(1, ["a"]);
    controls.fingerUp(1);
    expect(controls.read().a).toBe(true);
    expect(controls.read().a).toBe(false);
  });

  it("follows the newest key, and letters typed with Shift", () => {
    const controls = new Controls();
    controls.keyDown("d");
    controls.keyDown("ArrowLeft");
    expect(controls.held.x).toBe(-1);
    controls.keyUp("ArrowLeft");
    expect(controls.held.x).toBe(1);
    controls.keyDown("Shift");
    controls.keyUp("D");
    expect(controls.held).toEqual({ ...IDLE, b: true });
  });
});
