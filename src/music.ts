/*
 * Plays the tune over and over, a little ahead on the audio clock so a slow frame can't stutter it.
 */
import { noise, onAudio, output, running } from "./audio";
import { BEAT, BPM, CHORDS, ORDER, PARTS, STEPS } from "./tune";

/** Seconds. */
const STEP = 60 / BPM / 4;
/** The tune starts this far ahead, so its first note is whole. */
const LEAD = 0.05;
/** Notes are made this far ahead, as a page's timers can be a second late. */
const AHEAD = 1.2;
/** How long it takes to stop without a click. */
const CUT = 0.05;
/** How loud the music is under the effects. Tune by ear. */
const VOLUME = 0.3;

const SCALE: Record<string, number> = { C: 0, D: 2, E: 4, G: 7, A: 9 };
/** NaN for a note outside the scale. */
export const hz = (note: string) =>
  440 * 2 ** ((SCALE[note.slice(0, -1)] + 12 * (Number(note.at(-1)) + 1) - 69) / 12);

/** A bar has a place for each step, with a note and its length in steps where one starts. */
export function parse(melody: string) {
  let held: [hz: number, length: number] | null = null;
  return melody.split("|").map((bar) =>
    bar
      .trim()
      .split(/\s+/)
      .map((token) => {
        if (token === "-") {
          if (held) held[1]++;
          return null;
        }
        held = token === "." ? null : [hz(token), 1];
        return held;
      }),
  );
}

export const BARS = ORDER.flatMap(([name, lead]) => {
  const melody = parse(PARTS[name].melody);
  return PARTS[name].chords
    .split(" ")
    .map((chord, i) => ({ lead, melody: melody[i], strings: CHORDS[chord].split(" ").map(hz) }));
});
export const LOOP_SECONDS = BARS.length * STEPS * STEP;

/** Starts at bar `bar`. Nothing sounds until `fill` is called, and it must be called again in time. */
export function startTune(context: BaseAudioContext, to: AudioNode, at: number, bar: number) {
  const out = context.createGain();
  out.gain.value = VOLUME;
  out.connect(to);
  const flutes = context.createGain();
  const echo = context.createDelay();
  const wet = context.createGain();
  echo.delayTime.value = STEP * 3;
  wet.gain.value = 0.22;
  flutes.connect(out);
  flutes.connect(echo).connect(wet).connect(out);

  /** Joins a source to `to` through a gain that starts at 0. */
  function voice(
    source: AudioScheduledSourceNode,
    to: AudioNode | AudioParam,
    at: number,
    end: number,
  ) {
    const gain = context.createGain();
    // Now too, or the first sample can slip through at full volume and click.
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, at);
    // Either will do, but the types want one.
    source.connect(gain).connect(to as AudioNode);
    source.start(at);
    source.stop(end);
    return gain.gain;
  }
  function osc(type: OscillatorType, hz: number) {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = hz;
    return osc;
  }
  function hiss(type: BiquadFilterType, hz: number, q: number, to: AudioNode) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise(context);
    source.loop = true;
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    filter.connect(to);
    return { source, filter };
  }

  /** `breath` is how much air is in the tone. */
  function blow(hz: number, at: number, length: number, volume: number, breath: number) {
    const end = at + length + 0.15;
    const air = hiss("bandpass", hz * 2, 2, flutes);
    const tones = [osc("sine", hz), osc("triangle", hz * 2)];
    const levels = [
      [voice(tones[0], flutes, at, end), volume],
      [voice(tones[1], flutes, at, end), volume * 0.12],
      [voice(air.source, air.filter, at, end), volume * breath],
    ] as const;
    for (const [level, most] of levels) {
      level.linearRampToValueAtTime(most, at + 0.035);
      level.setTargetAtTime(most * 0.75, at + 0.035, 0.12);
      level.setTargetAtTime(0, at + length * 0.9, 0.03);
    }
    // The note is blown up to from just below, and a long one wavers.
    for (const { frequency } of tones) {
      const pitch = frequency.value;
      frequency.setValueAtTime(pitch * 0.97, at);
      frequency.exponentialRampToValueAtTime(pitch, at + 0.04);
      if (length < STEP * 2.5) continue;
      const waver = voice(osc("sine", 5.5), frequency, at, end);
      waver.linearRampToValueAtTime(pitch * 0.008, at + length);
    }
  }

  /** Two strings a hair apart, as on a charango. */
  function pluck(hz: number, at: number, ring: number, volume: number) {
    const body = context.createBiquadFilter();
    body.type = "lowpass";
    body.frequency.setValueAtTime(Math.min(6000, hz * 9), at);
    body.frequency.exponentialRampToValueAtTime(hz * 2, at + ring);
    body.connect(out);
    for (const apart of [0.998, 1.002]) {
      const level = voice(osc("sawtooth", hz * apart), body, at, at + ring);
      level.linearRampToValueAtTime(volume, at + 0.004);
      level.exponentialRampToValueAtTime(0.0005, at + ring);
    }
  }

  function drum(at: number, volume: number) {
    const skin = osc("sine", 130);
    skin.frequency.setValueAtTime(130, at);
    skin.frequency.exponentialRampToValueAtTime(62, at + 0.12);
    const level = voice(skin, out, at, at + 0.3);
    level.linearRampToValueAtTime(volume, at + 0.004);
    level.exponentialRampToValueAtTime(0.0005, at + 0.3);
    // The stick, as a phone's speaker can't play the skin.
    const stick = hiss("bandpass", 420, 1.2, out);
    const tap = voice(stick.source, stick.filter, at, at + 0.07);
    tap.linearRampToValueAtTime(volume * 0.9, at + 0.003);
    tap.exponentialRampToValueAtTime(0.0005, at + 0.07);
  }

  function shake(at: number, volume: number) {
    const { source, filter } = hiss("highpass", 5500, 0.7, out);
    const level = voice(source, filter, at, at + 0.06);
    level.linearRampToValueAtTime(volume, at + 0.012);
    level.exponentialRampToValueAtTime(0.0005, at + 0.06);
  }

  function play(bar: number, s: number, at: number) {
    const { lead, melody, strings } = BARS[bar];
    const sung = melody[s];
    if (sung) {
      const [hz, steps] = sung;
      if (lead !== "zampona") blow(hz, at, steps * STEP, 0.3, 0.25);
      else blow(hz, at, steps * STEP, 0.27, 0.8);
      if (lead === "both") blow(hz / 2, at, steps * STEP, 0.13, 0.8);
    }
    const string = strings[Number(BEAT.charango[s])];
    if (string) pluck(string, at, 0.4, s % 4 ? 0.055 : 0.08);
    if (s % 4 === 0) pluck(strings[0], at, 0.45, 0.13);
    if (BEAT.bombo[s] !== ".") drum(at, BEAT.bombo[s] === "B" ? 0.4 : 0.18);
    if (BEAT.shaker[s] !== ".") shake(at, s % 4 ? 0.035 : 0.06);
  }

  let n = bar * STEPS;
  let next = at;
  return {
    fill(until: number) {
      // After a late timer, carry on from now, or the missed notes would all sound at once.
      next = Math.max(next, context.currentTime);
      for (; next < until; next += STEP, n++)
        play(Math.floor(n / STEPS) % BARS.length, n % STEPS, next);
    },
    barAt(time: number) {
      const heard = Math.floor(n - (next - time) / STEP);
      return Math.floor(Math.max(heard, bar * STEPS) / STEPS) % BARS.length;
    },
    /** For good. Notes already made ahead go silent too. */
    stop() {
      out.gain.setTargetAtTime(0, context.currentTime, CUT / 4);
      setTimeout(() => out.disconnect(), CUT * 2000);
    },
  };
}

let context: AudioContext | undefined;
let playing: ReturnType<typeof startTune> | undefined;
/** Where to start from next. */
let bar = 0;
/** Nothing plays until then, on the audio clock. */
let silentUntil = 0;
let paused = false;
let timer: ReturnType<typeof setInterval> | undefined;

function halt() {
  if (!playing || !context) return;
  bar = playing.barAt(context.currentTime);
  playing.stop();
  playing = undefined;
}

function update() {
  const live = running();
  if (live && live !== context) {
    halt();
    context = live;
    silentUntil = 0;
  }
  if (!live || paused) {
    clearInterval(timer);
    timer = undefined;
    return;
  }
  timer ??= setInterval(update, 100);
  const now = live.currentTime;
  if (!playing && now >= silentUntil) playing = startTune(live, output(live), now + LEAD, bar);
  playing?.fill(now + AHEAD);
}
onAudio(update);

/** Makes room for a sound that matters more, then carries on, or starts again from the top. */
export function hush(seconds: number, fromTop = false) {
  if (!running()) return;
  update();
  halt();
  if (fromTop) bar = 0;
  silentUntil = context!.currentTime + seconds;
}

/** For a pause screen. Effects still play, and the sound button still works. */
export function pauseMusic() {
  paused = true;
  halt();
  update();
}
/** From the start of the bar where it was. */
export function resumeMusic() {
  paused = false;
  update();
}
