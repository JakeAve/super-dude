import { expect, test, vi } from "vite-plus/test";
import { copy, share } from "./share";

const url = "https://example.test/";
const nav = (share?: () => Promise<void>, writeText = vi.fn(async () => {})) =>
  ({ share, clipboard: { writeText } }) as unknown as Navigator;
const fails = (name: string) => () => Promise.reject(Object.assign(new Error(), { name }));

test("opens the sheet and copies nothing", async () => {
  const sheet = vi.fn(async () => {});
  const copy = vi.fn(async () => {});
  expect(await share(url, nav(sheet, copy))).toBeNull();
  expect(sheet).toHaveBeenCalledWith({ title: "Super Dude", url });
  expect(copy).not.toHaveBeenCalled();
});

test("closing the sheet copies nothing", async () => {
  const copy = vi.fn(async () => {});
  expect(await share(url, nav(fails("AbortError"), copy))).toBeNull();
  expect(copy).not.toHaveBeenCalled();
});

test("copies where there is no sheet, or it fails", async () => {
  for (const sheet of [undefined, fails("NotAllowedError")]) {
    const copy = vi.fn(async () => {});
    expect(await share(url, nav(sheet, copy))).toBe("Link copied");
    expect(copy).toHaveBeenCalledWith(url);
  }
});

test("says when the link could not be copied", async () => {
  const copy = vi.fn(fails("NotAllowedError"));
  expect(await share(url, nav(undefined, copy))).toBe("Copy failed");
});

test("copies without opening the sheet", async () => {
  const sheet = vi.fn(async () => {});
  const write = vi.fn(async () => {});
  expect(await copy(url, nav(sheet, write))).toBe("Link copied");
  expect(sheet).not.toHaveBeenCalled();
});
