/** What of a window says who looks at the page: its browser's name and its address. */
interface Page {
  navigator: { userAgent: string };
  location: { href: string };
}

/**
 * Says whether Chromatic is taking a snapshot of the page, by the test Chromatic's own `isChromatic()` makes:
 * its browser names itself Chromatic, or the page's address says `chromatic=true`.
 *
 * @param page - The window to ask: the page's own when left out, and none outside a browser.
 * @returns Whether the page is shown to Chromatic.
 */
export default function detectChromatic(
  page: Page | undefined = globalThis.window,
): boolean {
  return (
    page !== undefined &&
    (page.navigator.userAgent.includes("Chromatic") ||
      page.location.href.includes("chromatic=true"))
  );
}
