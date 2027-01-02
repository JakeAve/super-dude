/*
 * The one audio context, shared by the effects and the music, and whether sound is on.
 * It runs only after a press, while the page is visible and sound is on.
 * After a phone lock it can be dead for good, so a press replaces it. Nodes kept from one context
 * must be made again when `running` gives another. From Sprite Adventures.
 */

/** In milliseconds. A context gets this long to start, and its clock this long to move. */
const STARTING = 3000;
const STUCK = 250;

/** Other games share this address, so the name says whose it is. */
const KEY = "super-dude:sound";

let on = remembered();
let context: AudioContext | undefined;
let made = 0;
/** What the context's clock said, and when. */
let sample: { time: number; at: number } | undefined;
const listeners: (() => void)[] = [];
const limiters = new WeakMap<BaseAudioContext, AudioNode>();
const noises = new WeakMap<BaseAudioContext, AudioBuffer>();

function remembered() {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

/** Called when the context starts or stops, and when sound is turned on or off. */
export function onAudio(listener: () => void) {
  listeners.push(listener);
}
const tell = () => listeners.forEach((listener) => listener());

const wanted = () => on && document.visibilityState === "visible";

/** `state` lags behind these calls, so ask every time instead of checking it first. */
function follow() {
  if (!context) return;
  // A phone call can refuse this. The next press tries again.
  (wanted() ? context.resume() : context.suspend()).catch(() => {});
}

function look() {
  if (context) sample = { time: context.currentTime, at: performance.now() };
}

/** It never started, or it says "running" while its clock stands still. */
function dead({ state, currentTime }: AudioContext) {
  if (!wanted()) return false;
  if (state !== "running") return performance.now() - made > STARTING;
  return sample?.time === currentTime && performance.now() - sample.at > STUCK;
}

function replace() {
  const old = context;
  try {
    context = new AudioContext();
  } catch {
    // Every press comes through here, so go on without sound. The next press tries again.
    return follow();
  }
  made = performance.now();
  sample = undefined;
  context.addEventListener("statechange", tell);
  if (old) {
    old.removeEventListener("statechange", tell);
    old.close().catch(() => {});
  } else
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") look();
      follow();
    });
  follow();
  tell();
}

/** Browsers stay silent until a key or tap. Call this from those. */
export function unlock() {
  if (!context || dead(context)) return replace();
  // Only if the clock moved, or quick taps would keep putting off the check.
  if (sample?.time !== context.currentTime) look();
  follow();
}

export const soundOn = () => on;

/** Returns whether sound is on now. */
export function toggleSound() {
  on = !on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Blocked storage only means the choice is not remembered.
  }
  follow();
  tell();
  return on;
}

/** The context, or null while nothing can be heard. */
export const running = () => (on && context?.state === "running" ? context : null);

/** Where every sound goes. It turns many at once down, so they don't crackle. */
export function output(context: BaseAudioContext) {
  let limiter = limiters.get(context);
  if (!limiter) {
    limiter = new DynamicsCompressorNode(context, {
      threshold: -6,
      knee: 0,
      ratio: 20,
      attack: 0.001,
    });
    // A browser's compressor makes everything louder, so this puts back what the quiet parts gained.
    limiter.connect(new GainNode(context, { gain: 0.68 })).connect(context.destination);
    limiters.set(context, limiter);
  }
  return limiter;
}

/** A second of noise. */
export function noise(context: BaseAudioContext) {
  let buffer = noises.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noises.set(context, buffer);
  }
  return buffer;
}
