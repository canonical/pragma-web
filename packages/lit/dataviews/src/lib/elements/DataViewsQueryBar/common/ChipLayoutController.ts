import { isServer, type ReactiveController, type ReactiveElement } from "lit";

/** The chips' list in the field's content row, which clips its own chips. */
const LIST_SELECTOR = '.ds.query-input .content > [role="list"]';

/**
 * Counts the chips of a host's field that do not fit on its one line: those
 * past the list's clipped edge, or on a later row while the focused field
 * wraps. Each such chip's item is marked `data-clipped`, so the unfocused
 * field takes a press on it. It measures after each drawing, when the row
 * or a chip changes size, when fonts load, and as focus moves in the field.
 */
export default class ChipLayoutController implements ReactiveController {
  /** How many chips the field's one line hides. */
  hiddenCount = 0;
  private observer: ResizeObserver | undefined;
  private observed: Element | undefined;

  constructor(private readonly host: ReactiveElement) {
    host.addController(this);
  }

  /** Measure now, as the field asks when focus moves in it. */
  readonly measure = (): void => {
    const list = this.host.renderRoot.querySelector(LIST_SELECTOR);
    // Without a list there are no chips, so its edges matter to nothing.
    const row = list?.getBoundingClientRect() ?? { left: 0, right: 0 };
    const items = [...(list?.children ?? [])];
    const boxes = items.map((chip) => chip.getBoundingClientRect());
    // A later row starts at or below the first line's bottom: chips of
    // different heights share a line, centred on it.
    const firstTop = Math.min(...boxes.map((box) => box.top));
    const firstBottom = Math.min(...boxes.map((box) => box.bottom));
    let count = 0;
    items.forEach((item, index) => {
      const box = boxes.at(index);
      const isClipped =
        box !== undefined &&
        (box.right > row.right ||
          box.left < row.left ||
          (box.top > firstTop && box.top >= firstBottom));
      item.toggleAttribute("data-clipped", isClipped);
      if (isClipped) count += 1;
      // A chip that grows or shrinks, as when a web font arrives, is
      // measured again; observing an item twice does nothing.
      this.observer?.observe(item);
    });
    if (count !== this.hiddenCount) {
      this.hiddenCount = count;
      this.host.requestUpdate();
    }
  };

  hostConnected(): void {
    if (isServer) return;
    // Without ResizeObserver, the row is measured as it is drawn only.
    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(this.measure);
    }
    // jsdom, and older browsers, have no font set.
    this.host.ownerDocument.fonts?.addEventListener(
      "loadingdone",
      this.measure,
    );
  }

  hostUpdated(): void {
    const content =
      this.host.renderRoot.querySelector(".ds.query-input .content") ??
      undefined;
    if (content !== this.observed) {
      if (this.observed !== undefined) this.observer?.unobserve(this.observed);
      this.observed = content;
      if (content !== undefined) this.observer?.observe(content);
    }
    this.measure();
  }

  hostDisconnected(): void {
    this.observer?.disconnect();
    this.observer = undefined;
    this.observed = undefined;
    this.host.ownerDocument.fonts?.removeEventListener(
      "loadingdone",
      this.measure,
    );
  }
}
