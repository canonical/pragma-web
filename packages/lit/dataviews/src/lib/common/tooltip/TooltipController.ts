import type { ReactiveController, ReactiveElement } from "lit";

/** How long the pointer or the focus rests before a tooltip opens or closes. */
const DELAY_MS = 400;

/** The gap between a tooltip and what it describes, in pixels. */
const DISTANCE = 16;

/** How near the window's edge a tooltip may come, in pixels. */
const GUTTER = 24;

/** Where an open tooltip stands, once it is measured. */
type Placement = {
  readonly side: "top" | "bottom";
  readonly top: number;
  readonly left: number;
  /** How far its arrow stands from its middle, to point at the target. */
  readonly arrow: number;
};

/** The tooltip that is open, of every root on the page: one at a time. */
let shown: TooltipController | null = null;

/**
 * The tooltips of one shadow root, as far as they have a state: which one is
 * open, and where it stands. One opens a moment after the pointer or the
 * keyboard's focus rests on its target, never by touch, and closes a moment
 * after they leave, or at once by Escape.
 */
export default class TooltipController implements ReactiveController {
  /** The id of the open tooltip. */
  open: string | null = null;
  /** Where it stands; undefined until it is drawn and measured. */
  placement: Placement | undefined;

  private timer: ReturnType<typeof setTimeout> | undefined;
  /** The pointer that last pressed a target: a tap must open nothing. */
  private pressedBy: string | null = null;

  constructor(private readonly host: ReactiveElement) {
    host.addController(this);
  }

  /** The pointer came to rest on a target, or on its open tooltip. */
  readonly enter = (id: string, event: PointerEvent): void => {
    if (event.pointerType !== "touch") {
      this.schedule(id);
    }
  };

  /** The pointer left a target, or its tooltip. */
  readonly leave = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") {
      this.schedule(null);
    }
  };

  readonly press = (event: PointerEvent): void => {
    this.pressedBy = event.pointerType;
  };

  /** The focus came to a target: a tap brings it too, and opens nothing. */
  readonly focus = (id: string): void => {
    if (this.pressedBy !== "touch") {
      this.schedule(id);
    }
  };

  readonly blur = (): void => {
    this.pressedBy = null;
    this.schedule(null);
  };

  hostUpdated(): void {
    const { open } = this;
    if (open === null) {
      return;
    }
    const tooltip = [
      ...this.host.renderRoot.querySelectorAll<HTMLElement>(".ds.tooltip"),
    ].find(({ id }) => id === open);
    const target = [
      ...this.host.renderRoot.querySelectorAll<HTMLElement>(
        ".ds.tooltip-area > .target",
      ),
    ].find(
      ({ firstElementChild: control }) =>
        control?.getAttribute("aria-describedby") === open,
    );
    if (tooltip === undefined || target === undefined) {
      this.set(null);
      return;
    }
    const placement = this.place(
      target.getBoundingClientRect(),
      tooltip.getBoundingClientRect(),
    );
    const { placement: held } = this;
    if (
      held === undefined ||
      (Object.keys(placement) as (keyof Placement)[]).some(
        (key) => placement[key] !== held[key],
      )
    ) {
      this.placement = placement;
      this.host.requestUpdate();
    }
  }

  hostDisconnected(): void {
    this.set(null);
  }

  /** Above the target where it fits, else below; never past the gutter. */
  private place(target: DOMRect, tooltip: DOMRect): Placement {
    const above = target.top - tooltip.height - DISTANCE;
    const side = above >= GUTTER ? "top" : "bottom";
    const middle = target.left + target.width / 2;
    const widest = Math.max(GUTTER, innerWidth - GUTTER - tooltip.width);
    const left = Math.min(Math.max(GUTTER, middle - tooltip.width / 2), widest);
    return {
      side,
      top: side === "top" ? above : target.bottom + DISTANCE,
      left,
      arrow: middle - (left + tooltip.width / 2),
    };
  }

  /** Open one, or close, after the delay: at once while another is open. */
  private schedule(next: string | null): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (next === this.open) {
      return;
    }
    if (next !== null && shown !== null && shown !== this) {
      this.set(next);
      return;
    }
    this.timer = setTimeout(() => this.set(next), DELAY_MS);
  }

  private readonly closeOnEscape = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      this.set(null);
    }
  };

  private set(next: string | null): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (next === this.open) {
      return;
    }
    if (next === null) {
      if (shown === this) {
        shown = null;
      }
      document.removeEventListener("keydown", this.closeOnEscape);
    } else {
      shown?.set(null);
      shown = this;
      document.addEventListener("keydown", this.closeOnEscape);
    }
    this.open = next;
    this.placement = undefined;
    this.host.requestUpdate();
  }
}
