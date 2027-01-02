# Super Dude

A small platformer set in Peru, made for a phone held sideways. Run and jump through a village,
farming terraces, a rope-bridge gorge and old stone walls to the sun gate. Collect soles on the
way, and stomp the grumpy potatoes. A fall or a potato sends you back to the last apacheta you
passed, a pile of stones whose flag goes up.
Along ten levels, spring off a llama, ride a condor over the wide gorges and befriend a schnauzer,
who sees off one potato for you.

**Play it at [jakeave.github.io/super-dude](https://jakeave.github.io/super-dude/).**

|       | Phone     | Keyboard               |
| ----- | --------- | ---------------------- |
| Move  | pad       | arrow keys, or A and D |
| Jump  | A         | Space, Enter or Z      |
| Run   | B         | Shift or X             |
| Pause | top right | Escape or P            |
| Sound | top right | M                      |

To install it on an iPhone, open it in Safari and choose Share, then Add to Home Screen. On
Android, choose Install app or Add to Home screen from the browser's menu. Once it has loaded, it
also works offline.

## Work on it

Svelte and an HTML canvas, built with [Vite+](https://viteplus.dev). Run `npm install` first.

| Command         | Does                       |
| --------------- | -------------------------- |
| `npm run dev`   | dev server                 |
| `npm run check` | formatting, lint and types |
| `npm test`      | tests                      |
| `npm run build` | production build           |

Where things are, in `src/`:

- `sim.ts`: the rules
- `level.ts`: the levels, as text, in the order they are played
- `progress.ts`: remembers the level reached and the furthest unlocked
- `tuning.ts`: every number that sets the feel
- `game.ts`: the screens, and what the controls do on each
- `tune.ts`: the music's notes, and `sounds.ts`: the effects
- `art/`: the pixel art, drawn in code
