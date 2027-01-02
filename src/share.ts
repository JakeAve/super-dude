export const TITLE = "Super Dude";
/** What either may have to tell the player. */
export const COPIED = "Link copied";
export const FAILED = "Copy failed";

/**
 * Opens the system share sheet, or copies the link where there is none. Call straight from a click,
 * as browsers refuse both otherwise. `null` means there is nothing to tell the player.
 */
export async function share(url: string, nav: Navigator = navigator) {
  if (nav.share) {
    try {
      await nav.share({ title: TITLE, url });
      return null;
    } catch (error) {
      // The player closed the sheet, or pressed again while it was still open.
      const { name } = error as Error;
      if (name === "AbortError" || name === "InvalidStateError") return null;
    }
  }
  return copy(url, nav);
}

export async function copy(url: string, nav: Navigator = navigator) {
  try {
    await nav.clipboard.writeText(url);
    return COPIED;
  } catch {
    return FAILED;
  }
}
