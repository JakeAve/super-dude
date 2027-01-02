<script lang="ts">
  let { touch, level, start }: { touch: boolean; level: number; start: () => void } = $props();
</script>

<!-- The game's name is drawn with the scene, so it has the same pixels. -->
<div class={["title", { touch }]}>
  <button type="button" onclick={start} {@attach (el) => el.focus()}>
    <span lang="es">¡Vamos!</span>
    {#if level}
      {touch ? "Tap" : "Press Space"} for level {level + 1}
    {:else}
      {touch ? "Tap to start" : "Press Space"}
    {/if}
  </button>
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
  button {
    position: absolute;
    inset-block-end: var(--above-hero);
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
  /* Focused from the start, so a finger needs no ring to find it. */
  .touch button {
    outline: none;
  }
  /* The whole screen starts the game, but for the sound button above it. */
  button::after {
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
  .round,
  kbd {
    display: grid;
    place-items: center;
    min-inline-size: var(--key);
    block-size: var(--key);
    border-radius: var(--radius);
    background: var(--color-surface);
    color: var(--color-text-on-surface);
    font: inherit;
    line-height: var(--leading-none);
  }
  kbd {
    box-sizing: border-box;
    padding-inline: var(--space-2);
  }
  .round {
    border-radius: var(--circle);
  }
  .a {
    background: var(--color-accent);
    color: var(--color-text);
  }
  :is(.round, kbd):not(:first-child) {
    margin-inline-start: var(--space-2);
  }
  kbd + kbd:not(:first-child) {
    margin-inline-start: 0;
  }
</style>
