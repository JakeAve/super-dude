import { afterEach, expect, it, vi } from "vite-plus/test";
import { remember, remembered } from "./progress";

afterEach(() => vi.unstubAllGlobals());

it("remembers a level, and starts from the first if it is not one there is", () => {
  let kept: string | null = null;
  vi.stubGlobal("localStorage", {
    getItem: () => kept,
    setItem: (_: string, value: string) => (kept = value),
  });
  expect(remembered()).toBe(0);
  remember(1);
  expect(remembered()).toBe(1);
  for (kept of ["99", "-1", "0.5", "what", ""]) expect(remembered()).toBe(0);
});

it("starts from the first when storage is blocked", () => {
  vi.stubGlobal("localStorage", new Proxy({}, { get: () => expect.fail("blocked") }));
  remember(1);
  expect(remembered()).toBe(0);
});
