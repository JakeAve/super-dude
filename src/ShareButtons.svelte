<script lang="ts">
  /*
   * Copies or shares the link to the game. Neither is one of the screen's choices, because the A
   * button picks as soon as it is touched, which browsers do not count as a press that may do
   * either. Draws bare buttons, which the screen around them lays out and styles.
   */
  import { copy, COPIED, FAILED, share } from "./share";

  /** How long the answer stays on a button, in milliseconds. */
  const SHOWN = 2000;

  // Each only where the browser can, which takes a secure page.
  const actions = [
    ...("clipboard" in navigator ? [{ name: "Copy link", act: copy }] : []),
    ...("share" in navigator ? [{ name: "Share", act: share }] : []),
  ];

  let said = $state<{ name: string; answer: string } | null>(null);
  let timer: ReturnType<typeof setTimeout>;

  /** Space and Enter press these buttons, so the game must not take them for a jump. */
  function ownKey(e: KeyboardEvent) {
    if (e.key !== " " && e.key !== "Enter") return;
    e.stopPropagation();
    if (e.repeat) e.preventDefault();
  }
  async function click(
    e: MouseEvent & { currentTarget: HTMLElement },
    { name, act }: (typeof actions)[number],
  ) {
    // Not from the keyboard. Keeping the focus would make the next Space press this again.
    if (e.detail) e.currentTarget.blur();
    const answer = await act(location.href);
    clearTimeout(timer);
    said = answer ? { name, answer } : null;
    timer = setTimeout(() => (said = null), SHOWN);
  }
</script>

{#each actions as action (action.name)}
  <button type="button" onkeydown={ownKey} onclick={(e) => click(e, action)}>
    <!-- Every label is here, one over the other, so the button is as wide as the longest. -->
    <span class="labels">
      {#each [action.name, COPIED, FAILED] as label (label)}
        <span class={{ off: label !== (said?.name === action.name ? said.answer : action.name) }}>
          {label}
        </span>
      {/each}
    </span>
  </button>
{/each}
<!-- Beside the buttons, as a screen reader may not announce a change inside one. -->
<span class="sr-only" role="status">{said?.answer}</span>

<style>
  .labels {
    display: grid;
  }
  .labels span {
    grid-area: 1 / 1;
  }
  /* Takes its room, but is not seen or read out. */
  .off {
    visibility: hidden;
  }
</style>
