<script lang="ts">
  let { pause }: { pause: () => void } = $props();

  /** At once, as a browser may not make a click of it while another finger is down. */
  function press(e: PointerEvent) {
    if (e.button) return;
    e.preventDefault();
    pause();
  }
  /** Space and Enter press this button, so the game must not take them for a jump. */
  function ownKey(e: KeyboardEvent) {
    if (e.key === " " || e.key === "Enter") e.stopPropagation();
  }
</script>

<button
  type="button"
  class="corner"
  aria-label="Pause"
  aria-keyshortcuts="Escape P"
  onpointerdown={press}
  onkeydown={ownKey}
  onclick={pause}
>
  <svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M3 2h4v12H3zM9 2h4v12H9z" />
  </svg>
</button>

<style>
  button {
    margin-inline-end: var(--tap);
  }
</style>
