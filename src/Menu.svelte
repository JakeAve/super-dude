<script lang="ts">
  /*
   * A heading and what to choose from, between the pad and the buttons, which also work it.
   * Not a modal dialog: that would cover the sound button and the controls.
   */
  import type { Snippet } from "svelte";
  import { ACROSS, type Choice, type Command, type Screen } from "./game";
  import { LEVELS } from "./level";
  import ShareButtons from "./ShareButtons.svelte";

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
  const names = $derived<Record<Command, string>>({
    start: "Start",
    resume: "Resume",
    controls: "Controls",
    levels: "Levels",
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
    <div class={["choices", screen]} style:--across={ACROSS}>
      {#each choices as id, i (id)}
        {#if screen === "levels" && id === "back"}
          <!-- The levels still to be reached, before Back. -->
          {#each { length: LEVELS.length - i }, n}
            <button type="button" class="level" disabled aria-label="Level {i + n + 1}, locked">
              {i + n + 1}
            </button>
          {/each}
        {/if}
        <button
          type="button"
          class={[typeof id === "number" ? "level" : id, { marked: i === choice }]}
          aria-label={typeof id === "number" ? `Level ${id + 1}` : undefined}
          bind:this={buttons[i]}
          onfocus={() => mark(i)}
          onclick={() => pick(id)}
        >
          {typeof id === "number" ? id + 1 : names[id]}
        </button>
      {/each}
      {#if screen === "pause"}
        <ShareButtons />
      {/if}
    </div>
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
  .panel > :global(p) {
    margin: 0;
  }
  .choices {
    display: grid;
    gap: var(--space-2);
  }
  /* Side by side, so that the pause menu fits a phone on its side. */
  .pause {
    grid-template-columns: 1fr 1fr;
  }
  .pause > :not(.controls, .levels, .again, .title) {
    grid-column: 1 / -1;
  }
  /* Two to a row leaves no room to spare, and a second line would push the menu off the phone. */
  .pause > :global(button) {
    padding-inline: 0;
    white-space: nowrap;
  }
  /* With `.choices`, as the pause menu has a button of class `levels`. */
  .choices.levels {
    grid-template-columns: repeat(var(--across), 1fr);
    gap: var(--space-1);
  }
  .choices.levels > .back {
    grid-column: 1 / -1;
  }
  /* Copy link alone, where there is no share sheet, takes the whole row. */
  .pause > :global(button:nth-of-type(6):last-of-type) {
    grid-column: 1 / -1;
  }
  .choices button:disabled {
    opacity: var(--see-locked);
    cursor: default;
  }
  h2 {
    margin: 0;
    font-size: var(--text-xl);
    line-height: var(--leading-none);
  }
  /* The link buttons are drawn by their own component. */
  .choices :global(button) {
    min-block-size: var(--tap-row);
    border: 0;
    border-radius: var(--radius);
    background: var(--color-quiet);
    color: inherit;
    font: inherit;
    font-weight: var(--weight-bold);
    cursor: pointer;
  }
  .choices .marked {
    background: var(--color-accent);
    color: var(--color-text);
  }
</style>
