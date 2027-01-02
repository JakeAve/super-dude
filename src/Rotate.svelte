<script lang="ts">
  import { PHONE } from "./art/phone";
  import { canvasOf } from "./art/pixels";
</script>

<div class="rotate" role="alert">
  <img src={canvasOf(PHONE).toDataURL()} alt="" />
  <p>Turn your phone sideways to play</p>
</div>

<style>
  .rotate {
    position: fixed;
    inset: 0 0 auto;
    z-index: var(--z-screen);
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--space-6);
    block-size: 100dvh;
    border-block: var(--band) solid;
    border-image: var(--textile) 1;
    box-sizing: border-box;
    background: var(--color-bg);
    text-align: center;
  }
  img {
    inline-size: var(--picture);
    image-rendering: pixelated;
  }
  @media (prefers-reduced-motion: no-preference) {
    img {
      animation: turn var(--duration-turn) var(--ease-in-out) infinite;
    }
  }
  @keyframes turn {
    0%,
    20% {
      rotate: -90deg;
    }
    55%,
    100% {
      rotate: 0deg;
    }
  }
  p {
    max-inline-size: 16ch;
    margin: 0;
    font-size: var(--text-xl);
    font-weight: var(--weight-bold);
    line-height: var(--leading-tight);
  }
</style>
