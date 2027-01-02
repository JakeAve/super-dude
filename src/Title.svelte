<script lang="ts">
  import { type Choice } from "./game";
  import ShareButtons from "./ShareButtons.svelte";

  type Props = {
    touch: boolean;
    level: number;
    choice: number;
    pick: (choice: Choice) => void;
    mark: (choice: number) => void;
  };
  let { touch, level, choice, pick, mark }: Props = $props();

  const buttons: HTMLElement[] = $state([]);
  $effect(() => buttons[choice]?.focus());
</script>

<!-- The game's name is drawn with the scene, so it has the same pixels. -->
<div class={["title", { touch }]}>
  <button
    type="button"
    class="start"
    bind:this={buttons[0]}
    onfocus={() => mark(0)}
    onclick={() => pick("start")}
  >
    <span lang="es">¡Vamos!</span>
    {#if level}
      {touch ? "Tap" : "Press Space"} for level {level + 1}
    {:else}
      {touch ? "Tap to start" : "Press Space"}
    {/if}
  </button>
  <button
    type="button"
    class="levels"
    bind:this={buttons[1]}
    onfocus={() => mark(1)}
    onclick={() => pick("levels")}
  >
    Levels
  </button>
  <div class="links">
    <ShareButtons />
  </div>
  <p>
    {#if touch}
      <b class="round a">A</b> jumps <b class="round">B</b> runs
    {:else}
      <kbd>←</kbd><kbd>→</kbd> move <kbd>Space</kbd> jumps <kbd>Shift</kbd> runs
    {/if}
  </p>
</div>

<style>
  .title {
    position: fixed;
    inset: 0 0 auto;
    z-index: var(--z-screen);
    display: grid;
    align-content: end;
    justify-items: center;
    box-sizing: border-box;
    block-size: 100dvh;
    padding-block-end: max(var(--space-3), env(safe-area-inset-bottom));
  }
  /* The link buttons are drawn by their own component. */
  .title :global(button) {
    padding: var(--space-1) var(--space-4);
    border: 0;
    border-radius: var(--radius);
    background: var(--color-accent);
    box-shadow: var(--drop) var(--drop) 0 var(--color-shadow);
    color: var(--color-text);
    font: inherit;
    font-size: var(--text-lg);
    font-weight: var(--weight-bold);
    cursor: pointer;
  }
  .start {
    position: absolute;
    inset-block-end: var(--above-hero);
  }
  /* In the corners, above the part of the screen that starts the game. */
  .levels,
  .links {
    position: absolute;
    z-index: 1;
  }
  .levels {
    inset-block-start: max(var(--space-3), env(safe-area-inset-top));
    inset-inline-start: max(var(--space-4), env(safe-area-inset-left));
  }
  /* Under the sound button, one above the other, clear of the game's name and the pad. */
  .links {
    display: grid;
    gap: var(--space-2);
    inset-block-start: calc(max(var(--space-1), env(safe-area-inset-top)) + var(--tap));
    inset-inline-end: max(var(--space-4), env(safe-area-inset-right));
  }
  .title .levels,
  .links :global(button) {
    min-block-size: var(--tap-row);
    background: var(--color-surface);
    color: var(--color-text-on-surface);
  }
  /* Focused from the start, so a finger needs no ring to find it. */
  .touch .start {
    outline: none;
  }
  /* The whole screen starts the game, but for the sound button above it. */
  .start::after {
    content: "";
    position: fixed;
    inset: 0;
  }
  p {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius);
    background: var(--color-shadow);
    font-weight: var(--weight-bold);
  }
  :is(.round, kbd):not(:first-child) {
    margin-inline-start: var(--space-2);
  }
  kbd + kbd:not(:first-child) {
    margin-inline-start: 0;
  }
</style>
