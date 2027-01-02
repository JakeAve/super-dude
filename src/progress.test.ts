import { afterEach, expect, it, vi } from "vite-plus/test";
import { LEVELS } from "./level";
import { remember, remembered } from "./progress";

afterEach(() => vi.unstubAllGlobals());

function storage() {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  });
  return kept;
}

it("remembers both, and starts from the first if they are not levels there are", () => {
  const kept = storage();
  expect(remembered()).toEqual({ level: 0, unlocked: 0 });
  remember(1, 3);
  expect(remembered()).toEqual({ level: 1, unlocked: 3 });
  for (const bad of [`${LEVELS.length}`, "-1", "0.5", "what", ""]) {
    for (const key of kept.keys()) kept.set(key, bad);
    expect(remembered()).toEqual({ level: 0, unlocked: 0 });
  }
});

it("unlocks up to the level of a visit from before the pick", () => {
  storage().set("super-dude:level", "4");
  expect(remembered()).toEqual({ level: 4, unlocked: 4 });
});

it("starts from the first when storage is blocked", () => {
  vi.stubGlobal("localStorage", new Proxy({}, { get: () => expect.fail("blocked") }));
  remember(1, 1);
  expect(remembered()).toEqual({ level: 0, unlocked: 0 });
});
