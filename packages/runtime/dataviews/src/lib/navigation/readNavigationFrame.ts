/** The part of the browser's Navigation API that says where the address is. */
type BrowserNavigation = Pick<
  EventTarget,
  "addEventListener" | "removeEventListener"
> & {
  /** The navigation under way, if any. */
  readonly transition?: object | null;
  readonly currentEntry?: { readonly url: string | null } | null;
};

/** A browser's frame with the Navigation API. */
type NavigationFrame = {
  readonly navigation: BrowserNavigation;
  readonly location: { readonly href: string };
};

/** Whether a global is a frame whose browser has the Navigation API. */
const hasNavigation = (value: unknown): value is NavigationFrame =>
  typeof value === "object" &&
  value !== null &&
  "navigation" in value &&
  typeof value.navigation === "object" &&
  value.navigation !== null;

/**
 * The browser's frame, or null where it has no Navigation API. Its
 * navigation's `currententrychange` is heard once the address names the new entry, for
 * Back and for links alike, and never for a navigation that was cancelled
 * or overtaken.
 *
 * @note Impure by design: reads the browser's frame.
 *
 * @returns The frame, or null.
 */
export default function readNavigationFrame(): NavigationFrame | null {
  const frame: unknown = Reflect.get(globalThis, "window");
  return hasNavigation(frame) ? frame : null;
}
