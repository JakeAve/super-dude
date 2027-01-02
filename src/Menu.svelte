<script lang="ts">
  /*
   * A heading and what to choose from, between the pad and the buttons, which also work it.
   * Not a modal dialog: that would cover the sound button and the controls.
   */
  import type { Snippet } from "svelte";
  import { type Choice, type Screen } from "./game";

  type Props = {
    heading: string;
    /** The heading's language. */
    lang?: string;
    screen: Screen;
    choices: Choice[];
    choice: number;
    pick: (choice: Choice) => void;
    mark: (choice: number) => void;
    children?: Snippet;
  };
  let { heading, lang, screen, choices, choice, pick, mark, children }: Props = $props();

  const buttons: HTMLElement[] = $state([]);
  const names = $derived<Record<Choice, string>>({
    start: "Start",
    resume: "Resume",
    controls: "Controls",
    back: "Back",
    next: "Next level",
    again: screen === "win" ? "Play again" : "Start over",
    title: "Title screen",
  });

  $effect(() => buttons[choice]?.focus());
</script>

<div class="screen">
  <div class="panel" role="dialog" aria-labelledby="heading">
    <h2 id="heading" {lang}>{heading}</h2>
    {@render children?.()}
    {#each choices as id, i (id)}
      <button
        type="button"
        class={{ marked: i === choice }}
        bind:this={buttons[i]}
        onfocus={() => mark(i)}
        onclick={() => pick(id)}
      >
        {names[id]}
      </button>
    {/each}
  </div>
</div>

<style>
  .screen {
    position: fixed;
    inset: 0 0 auto;
    z-index: var(--z-screen);
    display: grid;
    place-items: center;
    block-size: 100dvh;
    pointer-events: none;
  }
  .panel {
    display: grid;
    gap: var(--space-2);
    box-sizing: border-box;
    inline-size: var(--panel);
    max-block-size: 100dvh;
    overflow-y: auto;
    padding: var(--space-4);
    border-block: var(--band) solid;
    border-image: var(--textile) 1;
    background: var(--color-surface);
    color: var(--color-text-on-surface);
    text-align: center;
    pointer-events: auto;
  }
  h2 {
    margin: 0;
    font-size: var(--text-xl);
    line-height: var(--leading-none);
  }
  button {
    min-block-size: var(--tap-row);
    border: 0;
    border-radius: var(--radius);
    background: var(--color-quiet);
    color: inherit;
    font: inherit;
    font-weight: var(--weight-bold);
    cursor: pointer;
  }
  .marked {
    background: var(--color-accent);
    color: var(--color-text);
  }
</style>
