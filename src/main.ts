import { mount } from "svelte";
import "./styles/tokens.css";
import "./styles/base.css";
import App from "./App.svelte";

mount(App, { target: document.querySelector("#app")! });

// Lets the game be installed and opened offline. Not in development, where it would serve old code.
// It works without, so a browser that refuses is fine.
if (import.meta.env.PROD) {
  navigator.serviceWorker
    ?.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: "none" })
    .catch(() => {});
}
