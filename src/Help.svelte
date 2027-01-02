<script lang="ts">
  /* What each control does, by key or by button, whichever the player is using. */
  import { type Choice } from "./game";
  import Menu from "./Menu.svelte";

  type Props = {
    touch: boolean;
    choices: Choice[];
    choice: number;
    pick: (choice: Choice) => void;
    mark: (choice: number) => void;
  };
  let { touch, ...menu }: Props = $props();
</script>

<Menu heading="Controls" screen="controls" {...menu}>
  <dl>
    <div>
      <dt>
        {#if touch}
          Pad <kbd>←</kbd><kbd>→</kbd>
        {:else}
          <kbd>←</kbd><kbd>→</kbd> or <kbd>A</kbd><kbd>D</kbd>
        {/if}
      </dt>
      <dd>Move</dd>
    </div>
    <div>
      <dt>
        {#if touch}
          <b class="round a">A</b>
        {:else}
          <kbd>Space</kbd> or <kbd>Z</kbd>
        {/if}
      </dt>
      <dd>Jump <small>Hold: higher</small></dd>
    </div>
    <div>
      <dt>
        {#if touch}
          <b class="round">B</b>
        {:else}
          <kbd>Shift</kbd> or <kbd>X</kbd>
        {/if}
      </dt>
      <dd>Run <small>Hold: faster</small></dd>
    </div>
    <div>
      <dt>
        {#if touch}
          Top right
          <kbd>
            <svg viewBox="0 0 16 16" shape-rendering="crispEdges" role="img" aria-label="pause">
              <path d="M3 2h4v12H3zM9 2h4v12H9z" />
            </svg>
          </kbd>
        {:else}
          <kbd>P</kbd> or <kbd>Esc</kbd>
        {/if}
      </dt>
      <dd>Pause</dd>
    </div>
    <div>
      <dt>
        {#if touch}
          Top right
          <kbd>
            <svg viewBox="0 0 16 16" shape-rendering="crispEdges" role="img" aria-label="speaker">
              <path d="M1 6h3v4H1zM4 5h1v6H4zM5 4h1v8H5zM6 3h1v10H6zM7 2h1v12H7z" />
              <path d="M10 6h1v4h-1zM12 4h1v1h-1zM13 5h1v6h-1zM12 11h1v1h-1z" />
            </svg>
          </kbd>
        {:else}
          <kbd>M</kbd>
        {/if}
      </dt>
      <dd>Sound</dd>
    </div>
  </dl>
</Menu>

<style>
  dl,
  dd {
    margin: 0;
  }
  dl {
    display: grid;
    gap: var(--space-1);
    text-align: start;
    line-height: var(--leading-tight);
  }
  dl div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  dt {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-sm);
  }
  dd {
    font-weight: var(--weight-bold);
    text-align: end;
  }
  small {
    display: block;
    font-size: var(--text-sm);
    font-weight: var(--weight-normal);
  }
  svg {
    inline-size: var(--icon-small);
    fill: currentColor;
  }
  /* Cream would not show on the cream panel. */
  :is(kbd, .round:not(.a)) {
    background: var(--color-quiet);
  }
</style>
