/*
 * Every sound effect, made with Web Audio as it plays, so there are no files to load.
 */
import { noise, output, running } from "./audio";
import { hush } from "./music";
import type { Event } from "./sim";
import { HURT_PAUSE, WIN_PAUSE } from "./tuning";

/** One sweep from one pitch to another. For noise, the pitch is the middle of a filter. */
type Part = [
  wave: "sine" | "triangle" | "noise",
  from: number,
  to: number,
  /** Seconds after the sound starts, and how long it lasts. */
  at: number,
  length: number,
  volume: number,
];

/** Notes one after another, all alike. */
const run = (wave: "sine" | "triangle", notes: number[], each: number, volume: number): Part[] =>
  notes.map((hz, i) => [wave, hz, hz, i * each, each * 2, volume]);

export const SOUNDS: Record<Event, Part[]> = {
  // Heard all the time, so the quietest.
  jump: [["sine", 380, 640, 0, 0.13, 0.11]],
  coin: [
    ["triangle", 1047, 1047, 0, 0.09, 0.15],
    ["triangle", 1568, 1568, 0.06, 0.24, 0.17],
  ],
  // Always with a coin, so only a knock under it.
  bump: [["triangle", 420, 260, 0, 0.09, 0.12]],
  stomp: [
    ["noise", 900, 250, 0, 0.13, 0.5],
    ["triangle", 320, 120, 0, 0.15, 0.24],
  ],
  // Panpipes going up, the last one held.
  checkpoint: [
    ...run("sine", [587, 784], 0.09, 0.15),
    ["sine", 1175, 1175, 0.18, 0.4, 0.14],
    ["triangle", 587, 587, 0.18, 0.4, 0.08],
  ],
  spring: [
    ["sine", 220, 880, 0, 0.28, 0.18],
    ["triangle", 110, 440, 0, 0.18, 0.14],
  ],
  // Two yaps.
  bark: [
    ["noise", 1100, 700, 0, 0.07, 0.4],
    ["triangle", 620, 360, 0, 0.09, 0.22],
    ["noise", 1100, 700, 0.14, 0.07, 0.4],
    ["triangle", 660, 380, 0.14, 0.09, 0.22],
  ],
  hurt: [
    ["triangle", 520, 390, 0, 0.16, 0.24],
    ["triangle", 390, 240, 0.15, 0.32, 0.24],
  ],
  // A flute falling, and a thud at the bottom.
  die: [
    ["sine", 880, 290, 0, 0.5, 0.17],
    ["triangle", 300, 130, 0.45, 0.2, 0.2],
    ["noise", 500, 200, 0.45, 0.14, 0.3],
  ],
  win: [
    ...run("triangle", [440, 523, 659, 784, 880, 1047], 0.11, 0.14),
    ["triangle", 1319, 1319, 0.7, 0.9, 0.12],
    ["sine", 880, 880, 0.7, 0.9, 0.1],
    ["sine", 659, 659, 0.7, 0.9, 0.08],
  ],
};

/** The music stops this long for these, in seconds. */
const HUSH: Partial<Record<Event, number>> = { hurt: HURT_PAUSE, die: 0.8, win: WIN_PAUSE };
/** The same sound twice within this is one sound, such as two coins taken at once. */
const AGAIN = 0.04;

/** How loud every effect is. Tune by ear. */
const VOLUME = 1.4;

export function makeSound(context: BaseAudioContext, to: AudioNode, name: Event, now: number) {
  for (const [wave, from, end, at, length, volume] of SOUNDS[name]) {
    const start = now + at;
    const gain = context.createGain();
    // Now too, or the first sample can slip through at full volume and click.
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, start);
    // Easing in takes the click off; very short sounds ease in faster.
    gain.gain.linearRampToValueAtTime(volume * VOLUME, start + Math.min(0.01, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.0005, start + length);
    gain.connect(to);

    let source: AudioScheduledSourceNode;
    let pitch: AudioParam;
    if (wave === "noise") {
      const buffer = context.createBufferSource();
      const filter = context.createBiquadFilter();
      buffer.buffer = noise(context);
      filter.type = "bandpass";
      buffer.connect(filter).connect(gain);
      [source, pitch] = [buffer, filter.frequency];
    } else {
      const osc = context.createOscillator();
      osc.type = wave;
      osc.connect(gain);
      [source, pitch] = [osc, osc.frequency];
    }
    pitch.setValueAtTime(from, start);
    pitch.exponentialRampToValueAtTime(end, start + length);
    source.start(start);
    source.stop(start + length);
  }
}

let heardOn: AudioContext | undefined;
let heard: Partial<Record<Event, number>> = {};

/** Plays what happened in one step. While silent, sounds are dropped, not saved up for later. */
export function hear(events: Event[]) {
  const context = running();
  if (!context || !events.length) return;
  if (heardOn !== context) heard = {};
  heardOn = context;
  const now = context.currentTime;
  for (const name of events) {
    if (now - (heard[name] ?? -1) < AGAIN) continue;
    heard[name] = now;
    makeSound(context, output(context), name, now);
    const quiet = HUSH[name];
    if (quiet) hush(quiet, name === "win");
  }
}
