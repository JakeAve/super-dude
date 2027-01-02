// Which level the player has got to, kept between visits.
import { LEVELS } from "./level";

/** Other games share this address, so the name says whose it is. */
const KEY = "super-dude:level";

/** The first level, unless what was kept is a level there is. */
export function remembered() {
  try {
    const level = Number(localStorage.getItem(KEY));
    return LEVELS[level] ? level : 0;
  } catch {
    return 0;
  }
}

export function remember(level: number) {
  try {
    localStorage.setItem(KEY, String(level));
  } catch {
    // Blocked storage only means the next visit starts from the first level.
  }
}
