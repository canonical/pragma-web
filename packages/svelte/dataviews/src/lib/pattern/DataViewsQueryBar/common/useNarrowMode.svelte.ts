import { untrack } from "svelte";
import { requestFrame } from "../../../reactivity/index.js";
import { NARROW_WIDTH_REM } from "./constants.js";

/** An area of the bar one width hides: the chips, or the narrow form's. */
type HiddenArea = "chips" | "narrow";

/** Each area's elements: the chips, and the summary that stands in for them. */
const AREAS: Readonly<Record<HiddenArea, string>> = {
  chips: ".ds.query-chips",
  narrow: ":scope > .summary",
};

/** The size of a rem in pixels, as the document's root sets it. */
const readRemPx = (document: Document): number =>
  Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

/** The width inside an element's padding, as a container query reads it. */
const readContentWidth = (element: HTMLElement): number => {
  const { paddingLeft, paddingRight } = getComputedStyle(element);
  return (
    element.clientWidth -
    Number.parseFloat(paddingLeft) -
    Number.parseFloat(paddingRight)
  );
};

/** Whether a bar this wide, in pixels, takes its narrow form. */
const isNarrowWidth = (width: number, document: Document): boolean =>
  width < NARROW_WIDTH_REM * readRemPx(document);

/**
 * Follow whether the bar's container is narrow, below the width its
 * container query hides the chips at, and make the moves the query cannot:
 * as the bar narrows, focus that was in a chip, or dropped from one as the
 * chips were hidden, moves to the entry; as it widens again, focus on the
 * summary, or dropped from it, moves to the entry likewise. The stylesheet
 * hides the chips; this only follows the same width, through a
 * `ResizeObserver`, so a server never says narrow.
 *
 * @param getRoot - Reads the bar's outer element.
 * @param getEntry - Reads the bar's own entry.
 * @param onNarrow - Called as the bar becomes narrow.
 * @param onWide - Called as it widens again, once it has been narrow.
 * @note Impure: observes the root's size, asks for frames, listens to the
 * document's focus and moves focus.
 */
export default function useNarrowMode(
  getRoot: () => HTMLElement | undefined,
  getEntry: () => HTMLElement | null | undefined,
  onNarrow: () => void,
  onWide: () => void,
): void {
  let isNarrow = $state(false);
  /** Whether the bar has been narrow, so widening is told from the start. */
  let wasNarrow = false;
  /**
   * Where focus last went among the items one width hides: a browser drops
   * the focus of an element the container query hides before the bar hears
   * of the width.
   */
  let lastArea: HiddenArea | null = null;

  const readArea = (target: EventTarget | null): HiddenArea | null => {
    const root = getRoot();
    if (root === undefined) return null;
    return (
      (Object.keys(AREAS) as HiddenArea[]).find(
        (area) =>
          root.querySelector(AREAS[area])?.contains(target as Node) === true,
      ) ?? null
    );
  };

  // Notes where focus goes among what one width hides, while the bar is on
  // the page: a press elsewhere, as on the page's blank space, takes focus
  // out of the area with no focus arriving anywhere.
  $effect(() => {
    const document = getRoot()?.ownerDocument;
    if (document === undefined) return;
    const handleFocusIn = (event: FocusEvent): void => {
      lastArea = readArea(event.target);
    };
    const handlePointerDown = (event: PointerEvent): void => {
      if (readArea(event.target) !== lastArea) lastArea = null;
    };
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  });
  // Follows the bar's width each time the page lays it out anew, while the bar
  // is on the page. Where the page has no resize observer, the bar stays wide.
  // It turns with the next frame: a change drawn while the browser still
  // reports sizes can leave another observer's report undelivered, which the
  // browser raises as an error of the page. The first width is read at once,
  // so that a narrow bar is never painted in its wide form. A bar with no
  // width is not laid out yet, and says nothing.
  $effect(() => {
    const root = getRoot();
    if (root === undefined || typeof ResizeObserver === "undefined") return;
    if (root.clientWidth > 0) {
      isNarrow = isNarrowWidth(readContentWidth(root), root.ownerDocument);
    }
    let callOff = (): void => {};
    const observer = new ResizeObserver((entries) => {
      for (const { contentRect } of entries) {
        const narrow = isNarrowWidth(contentRect.width, root.ownerDocument);
        callOff();
        callOff = requestFrame(() => {
          isNarrow = narrow;
        });
      }
    });
    observer.observe(root);
    return () => {
      callOff();
      observer.disconnect();
    };
  });
  // Tells the bar each time it turns narrow or wide again, and moves focus
  // off what that width hides, onto the entry.
  $effect(() => {
    const narrow = isNarrow;
    untrack(() => {
      const root = getRoot();
      if (root === undefined) return;
      // What this width hides: the chips when narrow, the summary when wide.
      const hidden: HiddenArea = narrow ? "chips" : "narrow";
      const { activeElement, body } = root.ownerDocument;
      // In a hidden item still, or dropped to the page from one it hid.
      const hadFocus =
        root.querySelector(AREAS[hidden])?.contains(activeElement) === true ||
        (activeElement === body && lastArea === hidden);
      if (!narrow) {
        const hasBeenNarrow = wasNarrow;
        wasNarrow = false;
        if (!hasBeenNarrow) return;
        onWide();
      } else {
        wasNarrow = true;
        onNarrow();
      }
      if (hadFocus) getEntry()?.focus();
    });
  });
}
