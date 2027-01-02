// Which level the player has got to, kept between visits.
import { LEVELS } from "./level";

/** Other games share this address, so the names say whose they are. */
const KEY = "super-dude:level";
const UNLOCKED = "super-dude:unlocked";

/** The first level, unless what was kept is a level there is. */
function read(key: string) {
  try {
    const level = Number(localStorage.getItem(key));
    return LEVELS[level] ? level : 0;
  } catch {
    return 0;
  }
}

/** Where to carry on from, and the furthest level that may be picked. */
export function remembered() {
  const level = read(KEY);
  // A visit from before there was a pick kept only the first.
  return { level, unlocked: Math.max(level, read(UNLOCKED)) };
}

export function remember(level: number, unlocked: number) {
  try {
    localStorage.setItem(KEY, String(level));
    localStorage.setItem(UNLOCKED, String(unlocked));
  } catch {
    // Blocked storage only means the next visit starts from the first level.
  }
}
