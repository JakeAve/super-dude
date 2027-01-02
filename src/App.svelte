<script lang="ts">
  import { MediaQuery } from "svelte/reactivity";
  import { canvasOf } from "./art/pixels";
  import { SOL } from "./art/tiles";
  import { type Choice, Game, type Screen } from "./game";
  import Help from "./Help.svelte";
  import { buttonsAt, type Input, type Point } from "./input";
  import { LEVELS, levelName } from "./level";
  import Menu from "./Menu.svelte";
  import { pauseMusic, resumeMusic } from "./music";
  import PauseButton from "./PauseButton.svelte";
  import { remembered, remember } from "./progress";
  import Rotate from "./Rotate.svelte";
  import SoundButton from "./SoundButton.svelte";
  import { hear } from "./sounds";
  import Title from "./Title.svelte";
  import { CLEAR } from "./tuning";
  import { draw, drawTitle, fit, type View } from "./view";
  import Win from "./Win.svelte";

  type Press = PointerEvent & { currentTarget: HTMLElement };

  const kept = remembered();
  const game = new Game(hear, kept.level, kept.unlocked);
  const { controls } = game;
  const upright = new MediaQuery("(pointer: coarse) and (orientation: portrait)");
  const calm = new MediaQuery("(prefers-reduced-motion: reduce)");
  let screen = $state<Screen>("title");
  let choices = $state.raw<Choice[]>([]);
  let choice = $state(0);
  let paused = $state(false);
  let level = $state(game.level);
  let touch = $state(matchMedia("(pointer: coarse)").matches);
  let held = $state.raw<Input>(controls.held);
  /** Copies what the page needs to know from the game. */
  function show() {
    held = controls.held;
    choice = game.choice;
    coins = game.world.coins;
    if (screen === game.screen) return;
    if (screen === "title") fillScreen();
    screen = game.screen;
    choices = game.choices;
    level = game.level;
    paused = game.paused;
    remember(game.reached, game.unlocked);
    if (paused) pauseMusic();
    else resumeMusic();
  }
  /** After a press or a release, which may pick something. */
  function pressed() {
    game.menu();
    show();
  }
  function pick(choice: Choice) {
    game.pick(choice);
    show();
  }
  function pause() {
    game.pause();
    show();
  }
  /** The player has gone away. Coming back never starts the game again by itself. */
  function leave() {
    game.letGo();
    pause();
  }
  /** Only on Android, as an iPad puts its own button over the coins. A browser may refuse. */
  function fillScreen() {
    if (!navigator.userAgent.includes("Android")) return;
    document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
  }
  let wide = $state(0);
  let high = $state(0);
  let coins = $state(0);
  let pad: HTMLElement;
  let ab: HTMLElement;
  let a: HTMLElement;
  let b: HTMLElement;

  function keydown(e: KeyboardEvent) {
    // A Mac never reports a key let go while Cmd is down, so let go of everything now.
    if (e.metaKey) {
      game.letGo();
      show();
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape" || e.key.toLowerCase() === "p") {
      if (e.repeat) return;
      if (paused || screen === "levels") {
        game.back();
        show();
      } else pause();
      return;
    }
    if (!controls.keyDown(e.key, e.repeat)) return;
    e.preventDefault();
    touch = false;
    pressed();
  }
  function keyup(e: KeyboardEvent) {
    controls.keyUp(e.key);
    pressed();
  }

  function onPad(e: Press): Point {
    const box = e.currentTarget.getBoundingClientRect();
    const half = box.width / 2;
    return { x: (e.clientX - box.left) / half - 1, y: (e.clientY - box.top) / half - 1 };
  }
  // Offsets, not boxes, because a pressed button is drawn a little to one side.
  const center = (el: HTMLElement): Point => ({
    x: el.offsetLeft + el.offsetWidth / 2,
    y: el.offsetTop + el.offsetHeight / 2,
  });
  function onButtons(e: Press) {
    const box = e.currentTarget.getBoundingClientRect();
    const at = { x: e.clientX - box.left, y: e.clientY - box.top };
    return buttonsAt(at, { a: center(a), b: center(b) }, a.offsetWidth / 2);
  }

  const surface = (
    down: (e: Press) => void,
    move: (e: Press) => void,
    up: (id: number) => void,
  ) => {
    const lift = (e: PointerEvent) => {
      up(e.pointerId);
      pressed();
    };
    return {
      onpointerdown(e: Press) {
        if (e.button) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        down(e);
        pressed();
      },
      onpointermove(e: Press) {
        move(e);
        pressed();
      },
      onpointerup: lift,
      onpointercancel: lift,
      onlostpointercapture: lift,
    };
  };
  const padSurface = surface(
    (e) => controls.padDown(e.pointerId, onPad(e)),
    (e) => controls.padMove(e.pointerId, onPad(e)),
    (id) => controls.padUp(id),
  );
  const buttonSurface = surface(
    (e) => controls.fingerDown(e.pointerId, onButtons(e)),
    (e) => controls.fingerMove(e.pointerId, onButtons(e)),
    (id) => controls.fingerUp(id),
  );

  /** Stops the iPhone magnifier and double-tap zoom. Needs a listener that is not passive. */
  function quiet(el: HTMLElement) {
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("touchstart", stop, { passive: false });
    el.addEventListener("contextmenu", stop);
    return () => {
      el.removeEventListener("touchstart", stop);
      el.removeEventListener("contextmenu", stop);
    };
  }

  /** Sizes the canvas to the screen, and measures how much of it the controls cover. */
  function measure(canvas: HTMLCanvasElement): View {
    const dpr = devicePixelRatio || 1;
    const size = fit(wide * dpr, high * dpr);
    const css = size.scale / dpr;
    canvas.width = size.w;
    canvas.height = size.h;
    canvas.style.width = `${size.w * css}px`;
    canvas.style.height = `${size.h * css}px`;
    if (!touch) return { ...size, left: 0, right: 0 };
    return {
      ...size,
      left: pad.getBoundingClientRect().right / css + CLEAR,
      right: (wide - ab.offsetLeft - b.offsetLeft) / css + CLEAR,
    };
  }

  function run(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d")!;
    let view: View;
    let measured = "";
    let last = performance.now();
    /** For what moves by itself, such as the clouds. It stands still while paused. */
    let time = 0;
    let request = requestAnimationFrame(function loop(now) {
      request = requestAnimationFrame(loop);
      // Here, not when the size changes, because resizing blanks the canvas until it is drawn.
      const size = [wide, high, devicePixelRatio, touch].join();
      if (size !== measured) view = measure(canvas);
      measured = size;
      const seconds = (now - last) / 1000;
      last = now;
      if (upright.current) game.pause();
      game.tick(seconds);
      if (game.screen === "play" || (!game.paused && !calm.current)) time += seconds;
      show();
      draw(ctx, LEVELS[game.level], game.world, view, game.part, time);
      if (game.screen === "title") drawTitle(ctx, view);
    });
    return () => cancelAnimationFrame(request);
  }
</script>

<svelte:window
  onkeydown={keydown}
  onkeyup={keyup}
  onblur={leave}
  onpagehide={leave}
  onpointerdowncapture={(e) => {
    if (e.pointerType === "touch") touch = true;
  }}
/>
<svelte:document onvisibilitychange={leave} />

<h1 class="sr-only">Super Dude</h1>
<div class={["game", { touch }]} bind:clientWidth={wide} bind:clientHeight={high} {@attach quiet}>
  <canvas aria-label="Game" {@attach run}></canvas>
  {#if paused || screen === "levels" || screen === "win"}<div class="scrim"></div>{/if}
  <!-- Not behind the pick from the title, where no level is being played. -->
  {#if screen !== "title" && (screen !== "levels" || paused)}
    <div class="hud">
      <p class="coins"><img src={canvasOf(SOL).toDataURL()} alt="" />S/ {coins}</p>
      <p class="level">{levelName(level)}</p>
    </div>
  {/if}
  <div class="pad" role="img" aria-label="Direction pad" bind:this={pad} {...padSurface}>
    <svg viewBox="0 0 48 48" shape-rendering="crispEdges" aria-hidden="true">
      <path class="base" d="M16 0h16v16h16v16H32v16H16V32H0V16h16z" />
      <path class={["arm", { on: held.y < 0 }]} d="M16 0h16v16H16z" />
      <path class={["arm", { on: held.y > 0 }]} d="M16 32h16v16H16z" />
      <path class={["arm", { on: held.x < 0 }]} d="M0 16h16v16H0z" />
      <path class={["arm", { on: held.x > 0 }]} d="M32 16h16v16H32z" />
      <path class="tip" d="M24 5l4 5h-8zM24 43l4-5h-8zM5 24l5-4v8zM43 24l-5-4v8z" />
    </svg>
  </div>
  <div class="ab" role="img" aria-label="B runs, A jumps" bind:this={ab} {...buttonSurface}>
    <span class={["b", { on: held.b }]} bind:this={b}>B</span>
    <span class={["a", { on: held.a }]} bind:this={a}>A</span>
  </div>
</div>
{#if upright.current}
  <Rotate />
{:else if screen === "title"}
  <Title {touch} {level} {choice} {pick} mark={(i) => (choice = game.choice = i)} />
{:else if screen === "pause"}
  <Menu
    heading="Paused"
    {screen}
    {choices}
    {choice}
    {pick}
    mark={(i) => (choice = game.choice = i)}
  >
    <p>{levelName(level)}</p>
  </Menu>
{:else if screen === "levels"}
  <Menu
    heading="Levels"
    {screen}
    {choices}
    {choice}
    {pick}
    mark={(i) => (choice = game.choice = i)}
  />
{:else if screen === "controls"}
  <Help {touch} {choices} {choice} {pick} mark={(i) => (choice = game.choice = i)} />
{:else if screen === "win"}
  <Win
    world={game.world}
    {level}
    {choices}
    {choice}
    {pick}
    mark={(i) => (choice = game.choice = i)}
  />
{:else}
  <PauseButton {pause} />
{/if}
<SoundButton />

<style>
  .game {
    position: relative;
    block-size: 100dvh;
    overflow: hidden;
    touch-action: none;
  }
  canvas {
    display: block;
    image-rendering: pixelated;
  }

  /* Under the controls, which work the menus too. */
  .scrim {
    position: absolute;
    inset: 0;
    background: var(--color-scrim);
  }
  .hud {
    position: absolute;
    inset-block-start: max(var(--space-3), env(safe-area-inset-top));
    inset-inline-start: max(var(--space-4), env(safe-area-inset-left));
    font-weight: var(--weight-bold);
    line-height: var(--leading-none);
    text-shadow: var(--drop) var(--drop) 0 var(--color-shadow);
    pointer-events: none;
  }
  .hud p {
    margin: 0;
  }
  .coins {
    display: flex;
    align-items: center;
    font-size: var(--text-xl);
  }
  .hud .level {
    margin-block-start: var(--space-1);
    font-size: var(--text-sm);
  }
  .coins img {
    inline-size: var(--icon);
    block-size: var(--icon);
    margin-inline-end: var(--space-2);
    image-rendering: pixelated;
  }

  .pad,
  .ab {
    position: absolute;
    inset-block-end: max(var(--space-4), env(safe-area-inset-bottom));
    opacity: var(--see-controls);
    touch-action: none;
  }
  .game:not(.touch) :is(.pad, .ab) {
    display: none;
  }
  .pad {
    inset-inline-start: max(var(--space-3), env(safe-area-inset-left));
    inline-size: var(--pad);
    block-size: var(--pad);
    filter: drop-shadow(var(--drop) var(--drop) 0 var(--color-shadow));
  }
  svg {
    display: block;
    pointer-events: none;
  }
  .base {
    fill: var(--color-surface);
  }
  .arm {
    fill: transparent;
  }
  .arm.on {
    fill: var(--color-accent);
  }
  .tip {
    fill: var(--color-text-on-surface);
  }

  /* One surface, with room around the buttons for a thumb that misses. */
  .ab {
    inset-inline-end: max(var(--space-3), env(safe-area-inset-right));
    display: flex;
    gap: var(--space-3);
    margin: calc(var(--space-6) * -1);
    padding: var(--space-6);
  }
  .ab span {
    display: grid;
    place-items: center;
    inline-size: var(--round);
    block-size: var(--round);
    border-radius: var(--circle);
    background: var(--color-surface);
    box-shadow: var(--drop) var(--drop) 0 var(--color-shadow);
    color: var(--color-text-on-surface);
    font-size: var(--text-xl);
    font-weight: var(--weight-bold);
    pointer-events: none;
  }
  /* Stepped, so the thumb rolls from B up to A. */
  .ab .a {
    margin-block: calc(var(--space-4) * -1) var(--space-4);
    background: var(--color-accent);
    color: var(--color-text);
  }
  .ab .on {
    translate: var(--drop) var(--drop);
    box-shadow: none;
  }
</style>
