<script lang="ts">
  import { canvasOf } from "./art/pixels";
  import { SOL } from "./art/tiles";
  import { type Choice, clock } from "./game";
  import { levelName } from "./level";
  import Menu from "./Menu.svelte";
  import type { World } from "./sim";

  type Props = {
    world: World;
    level: number;
    choices: Choice[];
    choice: number;
    pick: (choice: Choice) => void;
    mark: (choice: number) => void;
  };
  let { world, level, ...menu }: Props = $props();
</script>

<Menu heading="¡Llegaste!" lang="es" screen="win" {...menu}>
  <p>{levelName(level)}</p>
  <dl>
    <div>
      <dt><img src={canvasOf(SOL).toDataURL()} alt="" />Soles</dt>
      <dd>{world.coins} of {world.level.coins}</dd>
    </div>
    <div>
      <dt>Time</dt>
      <dd>{clock(world.time)}</dd>
    </div>
  </dl>
</Menu>

<style>
  p,
  dl,
  dd {
    margin: 0;
  }
  dl {
    display: flex;
    justify-content: space-around;
    line-height: var(--leading-tight);
  }
  dt {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-1);
    font-size: var(--text-sm);
  }
  img {
    inline-size: var(--icon-small);
    image-rendering: pixelated;
  }
  dd {
    font-size: var(--text-lg);
    font-weight: var(--weight-bold);
  }
</style>
