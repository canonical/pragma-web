import { isServer, type ReactiveController, type ReactiveElement } from "lit";

/**
 * The container inline size below which the bar takes its narrow form, in
 * rem: the chips give way to a summary button that opens the sheet. The
 * stylesheet's container query holds the same width.
 */
const NARROW_WIDTH_REM = 37.5;

/** An area of the bar one width hides: the chips, or the narrow form's. */
type HiddenArea = "chips" | "narrow";

/** Each area's elements: the chips, and the summary that stands in for them. */
const AREAS: Readonly<Record<HiddenArea, string>> = {
  chips: ".ds.query-chips",
  narrow: ".ds.data-views-query-bar > .summary",
};

type Options = {
  /** The bar's own entry, which takes the focus a hidden area had. */
  readonly entry: () => HTMLElement | null;
  readonly onNarrow: () => void;
  /** The bar widened again, once it has been narrow. */
  readonly onWide: () => void;
};

/**
 * Whether a host is narrow, below the width its stylesheet's container
 * query hides the chips at, and the moves the query cannot make: as the bar
 * narrows, focus that was in a chip, or dropped from one as the chips were
 * hidden, moves to the entry; as it widens again, focus on the summary, or
 * dropped from it, moves to the entry likewise. It follows the host's own
 * width through a `ResizeObserver`, and starts wide, as a server draws it.
 */
export default class NarrowController implements ReactiveController {
  private isNarrow = false;
  private observer: ResizeObserver | undefined;
  /**
   * Where focus last went among the items one width hides: a browser drops
   * the focus of an element the container query hides before the bar hears
   * of the width.
   */
  private lastArea: HiddenArea | null = null;
  /** The root whose focus is followed, while the host is connected. */
  private followed: EventTarget | undefined;

  constructor(
    private readonly host: ReactiveElement,
    private readonly options: Options,
  ) {
    host.addController(this);
  }

  hostConnected(): void {
    if (isServer || typeof ResizeObserver === "undefined") return;
    const { host } = this;
    this.observer = new ResizeObserver((entries) => {
      for (const { contentRect } of entries) {
        this.follow(
          contentRect.width <
            NARROW_WIDTH_REM *
              Number.parseFloat(
                getComputedStyle(host.ownerDocument.documentElement).fontSize,
              ),
        );
      }
    });
    this.observer.observe(host);
    this.followed = host.renderRoot;
    this.followed.addEventListener("focusin", this.handleFocusIn);
    host.ownerDocument.addEventListener("pointerdown", this.handlePointerDown);
  }

  hostDisconnected(): void {
    this.observer?.disconnect();
    this.observer = undefined;
    // A host that never connected, as one a server's page still holds back,
    // follows nothing.
    this.followed?.removeEventListener("focusin", this.handleFocusIn);
    this.followed = undefined;
    this.host.ownerDocument.removeEventListener(
      "pointerdown",
      this.handlePointerDown,
    );
  }

  private readArea(target: EventTarget | null): HiddenArea | null {
    const root = this.host.renderRoot;
    return (
      (Object.keys(AREAS) as HiddenArea[]).find((area) =>
        root.querySelector(AREAS[area])?.contains(target as Node),
      ) ?? null
    );
  }

  private readonly handleFocusIn = (event: Event): void => {
    this.lastArea = this.readArea(event.target);
  };

  /**
   * A press elsewhere, as on the page's blank space, takes focus out of the
   * area with no focus arriving anywhere.
   */
  private readonly handlePointerDown = (event: Event): void => {
    if (this.readArea(event.composedPath().at(0) ?? null) !== this.lastArea) {
      this.lastArea = null;
    }
  };

  private follow(isNarrow: boolean): void {
    if (isNarrow === this.isNarrow) return;
    this.isNarrow = isNarrow;
    const { host } = this;
    // What this width hides: the chips when narrow, the summary when wide.
    const hidden: HiddenArea = isNarrow ? "chips" : "narrow";
    const active = host.shadowRoot?.activeElement ?? null;
    const outer = host.ownerDocument.activeElement;
    // In a hidden item still, or dropped to the page from one it hid.
    const hadFocus =
      (active !== null &&
        host.renderRoot.querySelector(AREAS[hidden])?.contains(active) ===
          true) ||
      ((outer === null || outer === host.ownerDocument.body) &&
        this.lastArea === hidden);
    if (isNarrow) {
      this.options.onNarrow();
    } else {
      this.options.onWide();
    }
    if (hadFocus) this.options.entry()?.focus();
  }
}
