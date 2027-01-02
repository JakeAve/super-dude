<script lang="ts">
  /*
   * Turns sound on and off, and starts it on the first press anywhere. Use one for the whole page,
   * outside anything that prevents `touchstart`, as that stops a finger's click.
   */
  import { soundOn, toggleSound, unlock } from "./audio";

  let on = $state(soundOn());
  const toggle = () => (on = toggleSound());

  function anyKey(e: KeyboardEvent) {
    unlock();
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.toLowerCase() === "m") toggle();
  }
  /** Space and Enter press this button, so the game must not take them for a jump. */
  function ownKey(e: KeyboardEvent) {
    if (e.key !== " " && e.key !== "Enter") return;
    e.stopPropagation();
    if (e.repeat) e.preventDefault();
  }
  function click(e: MouseEvent & { currentTarget: HTMLElement }) {
    toggle();
    // Not from the keyboard. Keeping the focus would make the next Space press this, not jump.
    if (e.detail) e.currentTarget.blur();
  }
</script>

<svelte:window
  onkeydowncapture={anyKey}
  onpointerdowncapture={unlock}
  onpointerupcapture={unlock}
/>

<button
  type="button"
  aria-label="Sound"
  aria-pressed={on}
  aria-keyshortcuts="M"
  onkeydown={ownKey}
  onclick={click}
>
  <svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M1 6h3v4H1zM4 5h1v6H4zM5 4h1v8H5zM6 3h1v10H6zM7 2h1v12H7z" />
    {#if on}
      <path d="M10 6h1v4h-1zM12 4h1v1h-1zM13 5h1v6h-1zM12 11h1v1h-1z" />
    {:else}
      <path
        d="M9 5h2v1h1v1h1v-1h1v-1h2v1h-1v1h-1v2h1v1h1v1h-2v-1h-1v-1h-1v1h-1v1h-2v-1h1v-1h1v-2h-1v-1h-1z"
      />
    {/if}
  </svg>
</button>

<style>
  button {
    position: fixed;
    inset-block-start: max(var(--space-1), env(safe-area-inset-top));
    inset-inline-end: max(var(--space-3), env(safe-area-inset-right));
    z-index: var(--z-sound);
    display: grid;
    place-items: center;
    inline-size: var(--tap);
    block-size: var(--tap);
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-text);
    cursor: pointer;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }
  svg {
    inline-size: var(--sound-icon);
    block-size: var(--sound-icon);
    fill: currentColor;
    filter: drop-shadow(var(--drop) var(--drop) 0 var(--color-shadow));
    pointer-events: none;
  }
</style>
