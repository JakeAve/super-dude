import { describe, expect, it, vi } from "vite-plus/test";
import code from "./sw.js?raw";

const SCOPE = "https://example.test/super-dude/";
const CACHE = `super-dude ${SCOPE} `;

/** Runs the real worker with a stand-in browser, and hands back what it listens for. */
function load(network: () => Promise<Response>, names: string[] = []) {
  const on: Record<string, (event: object) => void> = {};
  const deleted: string[] = [];
  const match = vi.fn(async () => new Response("old copy"));
  const caches = {
    open: async () => ({ match }),
    keys: async () => names,
    delete: async (name: string) => deleted.push(name),
  };
  const browser = {
    VERSION: "new",
    addEventListener: (name: string, run: (event: object) => void) => (on[name] = run),
    registration: { scope: SCOPE },
    caches,
    fetch: vi.fn(network),
  };
  // oxlint-disable-next-line typescript/no-implied-eval -- runs the shipped worker file itself
  new Function(...Object.keys(browser), code)(...Object.values(browser));
  return { on, deleted, match, fetch: browser.fetch };
}

async function open(worker: ReturnType<typeof load>) {
  let answer!: Promise<Response>;
  worker.on.fetch({
    request: { method: "GET", mode: "navigate", url: SCOPE },
    respondWith: (response: Promise<Response>) => (answer = response),
  });
  return (await answer).text();
}

describe("the service worker", () => {
  it("opens the page from the server, past the browser's cache, when it can", async () => {
    const worker = load(async () => new Response("new build"));
    expect(await open(worker)).toBe("new build");
    expect(worker.fetch.mock.calls[0]).toMatchObject([{}, { cache: "no-cache" }]);
  });

  it("opens the copy when the server can't be reached or is failing", async () => {
    expect(await open(load(() => Promise.reject(new Error("offline"))))).toBe("old copy");
    expect(await open(load(async () => new Response("down", { status: 503 })))).toBe("old copy");
  });

  it("finds a kept file whatever the server said it varies by", async () => {
    const worker = load(async () => new Response());
    worker.on.fetch({ request: { method: "GET", mode: "cors" }, respondWith: () => {} });
    await vi.waitFor(() => expect(worker.match).toHaveBeenCalled());
    expect(worker.match.mock.calls[0]).toMatchObject([{}, { ignoreVary: true }]);
  });

  it("throws away this game's older copies and nothing else", async () => {
    const worker = load(async () => new Response(), [`${CACHE}old`, `${CACHE}new`, "another site"]);
    let done!: Promise<unknown>;
    worker.on.activate({ waitUntil: (work: Promise<unknown>) => (done = work) });
    await done;
    expect(worker.deleted).toEqual([`${CACHE}old`]);
  });
});
