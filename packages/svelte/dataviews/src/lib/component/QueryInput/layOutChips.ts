import type { Attachment } from "svelte/attachments";

/** The chips' list in the content row, which clips its own chips. */
const LIST_SELECTOR = ':scope > [role="list"]';

/**
 * Count the chips in a query input's list that do not fit on the field's one
 * line: those past the list's clipped edge, or on a later row while the
 * focused field wraps. Each such chip's item is marked `data-clipped`, so
 * the unfocused field takes a press on it. It measures as it attaches, when
 * the row or a chip changes size, when fonts load, and when the host asks.
 *
 * @param report - Called with the number of hidden chips, as it changes.
 * @param share - Handed the function that measures again, for the host.
 * @returns The attachment of the content row.
 * @note Impure: reads layout, observes sizes and marks the list's items.
 */
export default function layOutChips(
  report: (hidden: number) => void,
  share: (measure: () => void) => void,
): Attachment<HTMLElement> {
  return (content) => {
    let observer: ResizeObserver | null = null;
    let counted = 0;
    const measure = (): void => {
      const list = content.querySelector(LIST_SELECTOR);
      // Without a list there are no chips, so its edges matter to nothing.
      const row = list?.getBoundingClientRect() ?? { left: 0, right: 0 };
      const items = [...(list?.children ?? [])];
      const boxes = items.map((chip) => chip.getBoundingClientRect());
      // A later row starts at or below the first line's bottom: chips of
      // different heights share a line, centred on it.
      const firstTop = Math.min(...boxes.map((box) => box.top));
      const firstBottom = Math.min(...boxes.map((box) => box.bottom));
      const isHidden = (box: DOMRect): boolean =>
        box.right > row.right ||
        box.left < row.left ||
        (box.top > firstTop && box.top >= firstBottom);
      let count = 0;
      items.forEach((item, index) => {
        const box = boxes.at(index);
        const isClipped = box !== undefined && isHidden(box);
        item.toggleAttribute("data-clipped", isClipped);
        if (isClipped) count += 1;
        // A chip that grows or shrinks, as when a web font arrives, is
        // measured again; observing an item twice does nothing.
        observer?.observe(item);
      });
      if (count === counted) return;
      counted = count;
      report(count);
    };
    share(measure);
    // Without ResizeObserver, the row is measured as the host asks only.
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(content);
    }
    measure();
    // Fonts that load after the first drawing change every chip's width;
    // jsdom, and older browsers, have no font set.
    const fonts = document.fonts as FontFaceSet | undefined;
    fonts?.addEventListener?.("loadingdone", measure);
    return () => {
      observer?.disconnect();
      fonts?.removeEventListener?.("loadingdone", measure);
    };
  };
}
