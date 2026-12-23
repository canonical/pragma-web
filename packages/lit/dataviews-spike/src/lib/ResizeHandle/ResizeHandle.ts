import {
  assertInvariant,
  type ColumnResize,
  createColumnResize,
  type GridInteraction,
  type SizingBounds,
} from "@canonical/dataviews-core/bindings";
import { html, LitElement, nothing, type PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import type { RootScope } from "../context/rootContext.js";
import DataViewsValueController from "../controllers/DataViewsValueController.js";

const isPrimary = (event: PointerEvent): boolean =>
  event.isPrimary && event.button === 0;

const requestFrame = (run: () => void): (() => void) => {
  const frame = requestAnimationFrame(run);
  return () => cancelAnimationFrame(frame);
};

/**
 * Keep the click of a press already used from the heading under it. Whatever
 * comes next instead ends the wait.
 */
const swallowNextClick = (): void => {
  const waiting = new AbortController();
  const options = { capture: true, signal: waiting.signal };
  window.addEventListener(
    "click",
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      waiting.abort();
    },
    options,
  );
  for (const type of ["pointerdown", "pointercancel", "keydown"]) {
    window.addEventListener(type, () => waiting.abort(), options);
  }
};

/** In the header row, or level with it past its end, in the same table. */
const isInHeaderRow = (row: Element, event: PointerEvent): boolean => {
  const [pressed] = event.composedPath();
  if (!(pressed instanceof Node) || !row.closest("table")?.contains(pressed)) {
    return false;
  }
  const { top, bottom } = row.getBoundingClientRect();
  return (
    row.contains(pressed) || (event.clientY >= top && event.clientY <= bottom)
  );
};

/** Scroll the table until the edge being moved is in it. */
const reveal = (handle: Element): void => {
  const table = handle.closest("table");
  if (table === null) {
    return;
  }
  const edge = handle.getBoundingClientRect();
  const start = table.getBoundingClientRect().left + table.clientLeft;
  const end = start + table.clientWidth;
  if (edge.right > end) {
    table.scrollLeft += edge.right - end;
  } else if (edge.left < start) {
    table.scrollLeft -= start - edge.left;
  }
};

/**
 * One column's edge. It draws in the table's own root, whose heading names
 * it; only once scripts run, so nothing of it is hydrated.
 */
@customElement("ds-data-table-resize-handle")
export default class ResizeHandle extends LitElement {
  @property({ attribute: false })
  interaction: GridInteraction | undefined;
  @property({ attribute: false })
  column = "";
  @property({ attribute: false })
  header = "";
  @property({ attribute: false })
  width = 0;
  @property({ attribute: false })
  bounds: SizingBounds = { min: 0, max: Number.POSITIVE_INFINITY };
  @property({ attribute: false })
  labelledBy = "";
  @property({ attribute: false })
  scope: RootScope | undefined;

  private resize: ColumnResize | undefined;
  private readonly mode = new DataViewsValueController(
    this,
    () => this.resize?.state,
  );
  /** What the page is listened to for, in the mode in force. */
  private listening: AbortController | undefined;
  private listenedMode: string | undefined;
  private stopRevealing: (() => void) | undefined;

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  protected override willUpdate(changed: PropertyValues): void {
    const { interaction } = this;
    if (
      interaction === undefined ||
      (this.resize !== undefined &&
        !changed.has("interaction") &&
        !changed.has("column"))
    ) {
      return;
    }
    this.rest();
    this.resize = createColumnResize({
      column: this.column,
      interaction,
      read: () => ({
        width: this.width,
        bounds: this.bounds,
        direction:
          getComputedStyle(this.findCell()).direction === "rtl" ? "rtl" : "ltr",
      }),
      onPlacing: () => this.scope?.announcer.announce(this.describe()),
      requestFrame,
    });
    this.stopRevealing = interaction.state.subscribe(() => {
      const state = interaction.state.get();
      if (state.status === "resizing" && state.columnId === this.column) {
        requestFrame(() => reveal(this));
      }
    });
  }

  protected override updated(): void {
    this.listen(this.mode.value);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.rest();
  }

  override render(): unknown {
    const { bounds, resize, scope } = this;
    if (resize === undefined || scope === undefined) {
      return undefined;
    }
    const width = Math.round(this.width);
    const isPlacing = this.mode.value === "placing";
    const hintId = `${this.labelledBy}-placing`;
    return html`<div
      role="separator"
      class="handle"
      tabindex="0"
      data-control=${`resize:${this.column}`}
      aria-orientation="vertical"
      aria-labelledby=${this.labelledBy}
      aria-describedby=${isPlacing ? hintId : nothing}
      aria-valuenow=${width}
      aria-valuemin=${bounds.min}
      aria-valuemax=${Number.isFinite(bounds.max) ? bounds.max : nothing}
      aria-valuetext=${scope.messages.columnWidth(width)}
      @pointerdown=${(event: PointerEvent) => {
        if (isPrimary(event)) {
          resize.pointerDown(event.clientX);
        }
      }}
      @keydown=${(event: KeyboardEvent) => {
        if (resize.press(event)) {
          event.preventDefault();
        }
      }}
    ></div>${isPlacing ? html`<span id=${hintId} class="hint">${this.describe()}</span>` : nothing}`;
  }

  private describe(): string {
    return this.scope?.messages.columnEndPlacement(this.header) ?? "";
  }

  private findCell(): Element {
    return assertInvariant(this.closest("th"), "a handle in a heading");
  }

  private rest(): void {
    this.resize?.cancel();
    this.resize = undefined;
    this.listening?.abort();
    this.listenedMode = undefined;
    this.stopRevealing?.();
  }

  private listen(mode: string | undefined): void {
    const { resize } = this;
    if (mode === this.listenedMode || resize === undefined) {
      return;
    }
    this.listenedMode = mode;
    this.listening?.abort();
    this.listening = new AbortController();
    const { signal } = this.listening;
    if (mode === "dragging") {
      const move = ({ clientX }: PointerEvent) => resize.pointerMove(clientX);
      const end = ({ clientX }: PointerEvent) => resize.pointerUp(clientX);
      window.addEventListener("pointermove", move, { signal });
      window.addEventListener("pointerup", end, { signal });
      window.addEventListener("pointercancel", resize.cancel, { signal });
    }
    if (mode === "placing") {
      this.listenForPlace(resize, signal);
    }
  }

  /** The next press decides; Escape, or focus leaving the heading, ends it. */
  private listenForPlace(resize: ColumnResize, signal: AbortSignal): void {
    const cell = this.findCell();
    const row = assertInvariant(cell.closest("tr"), "a heading in a row");
    window.addEventListener(
      "pointerdown",
      (event) => {
        if (!isPrimary(event) || event.composedPath().includes(this)) {
          return;
        }
        if (!isInHeaderRow(row, event)) {
          resize.place(null);
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        swallowNextClick();
        const { left, right } = cell.getBoundingClientRect();
        resize.place(
          getComputedStyle(cell).direction === "rtl"
            ? right - event.clientX
            : event.clientX - left,
        );
      },
      { capture: true, signal },
    );
    cell.addEventListener(
      "keydown",
      (event) => {
        if ((event as KeyboardEvent).key === "Escape") {
          resize.cancel();
        }
      },
      { capture: true, signal },
    );
    cell.addEventListener(
      "focusout",
      (event) => {
        const { relatedTarget } = event as FocusEvent;
        if (
          document.hasFocus() &&
          !cell.contains(relatedTarget as Node | null)
        ) {
          resize.cancel();
        }
      },
      { signal },
    );
  }
}
