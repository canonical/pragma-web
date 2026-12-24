import {
  type ColumnResize,
  createColumnResize,
  type GridInteraction,
  type SizingBounds,
} from "@canonical/dataviews-core/bindings";
import type { ReactiveController, ReactiveElement } from "lit";

/** What ends the wait for the click of a press already used. */
const ENDS_OF_A_PRESS = ["pointerdown", "pointercancel", "keydown"] as const;

/** One column's edge as it is drawn, read as each gesture needs it. */
type Edge = {
  readonly interaction: GridInteraction;
  readonly width: number;
  readonly bounds: SizingBounds;
  /** Say how placing works, once it starts. */
  readonly onPlacing: () => void;
};

type Held = {
  readonly resize: ColumnResize;
  readonly interaction: GridInteraction;
  edge: Edge;
  /** The mode whose listeners are in place. */
  mode: ReturnType<ColumnResize["state"]["get"]>;
  /** Whether the edge moved since it was last brought into view. */
  moved: boolean;
  stopListening: () => void;
  readonly release: () => void;
};

const requestFrame = (run: () => void): (() => void) => {
  const frame = requestAnimationFrame(run);
  return () => cancelAnimationFrame(frame);
};

const isPrimaryPress = (event: PointerEvent): boolean =>
  event.isPrimary && event.button === 0;

/**
 * Keep the click of a press already used from the heading under it, or
 * placing over a heading would sort by it. Whatever comes next instead ends
 * the wait.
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
  for (const type of ENDS_OF_A_PRESS) {
    window.addEventListener(type, () => waiting.abort(), options);
  }
};

/** In the header row, or level with it past its end, in the same table. */
const isInHeaderRow = (row: Element, event: PointerEvent): boolean => {
  // The press as the table's own root sees it, not as the page does.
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
const reveal = (strip: Element): void => {
  const table = strip.closest("table");
  if (table === null) {
    return;
  }
  const edge = strip.getBoundingClientRect();
  const start = table.getBoundingClientRect().left + table.clientLeft;
  const end = start + table.clientWidth;
  if (edge.right > end) {
    table.scrollLeft += edge.right - end;
  } else if (edge.left < start) {
    table.scrollLeft -= start - edge.left;
  }
};

/**
 * The edges of a table's columns as they are dragged, placed or nudged: one
 * of the core's `ColumnResize` for each handle drawn, and what needs the
 * page. The core holds the rules; this listens for the pointer while an edge
 * is "dragging", and for the next press while it is "placing".
 */
export default class ColumnResizeController implements ReactiveController {
  private readonly held = new Map<string, Held>();
  private drawn = new Set<string>();

  constructor(private readonly host: ReactiveElement) {
    host.addController(this);
  }

  /**
   * The edge of one column, as the handle drawn for it reads it: made as the
   * handle is first drawn, and kept while it is.
   *
   * @param column - The column's id.
   * @param edge - The column as it is drawn now.
   * @returns What the handle tells of its presses and keys.
   */
  read(column: string, edge: Edge): ColumnResize {
    this.drawn.add(column);
    const held = this.held.get(column);
    if (held !== undefined && held.interaction === edge.interaction) {
      held.edge = edge;
      return held.resize;
    }
    held?.release();
    const resize = createColumnResize({
      column,
      interaction: edge.interaction,
      read: () => {
        const { width, bounds } = this.held.get(column)?.edge ?? edge;
        const cell = this.findCell(column);
        return {
          width,
          bounds,
          direction:
            cell !== null && getComputedStyle(cell).direction === "rtl"
              ? "rtl"
              : "ltr",
        };
      },
      onPlacing: () => this.held.get(column)?.edge.onPlacing(),
      requestFrame,
    });
    const stops = [
      resize.state.subscribe(() => this.host.requestUpdate()),
      edge.interaction.state.subscribe(() => {
        const state = edge.interaction.state.get();
        const entry = this.held.get(column);
        if (entry !== undefined) {
          entry.moved ||=
            state.status === "resizing" && state.columnId === column;
        }
      }),
    ];
    this.held.set(column, {
      resize,
      interaction: edge.interaction,
      edge,
      mode: "idle",
      moved: false,
      stopListening: () => undefined,
      release: () => {
        for (const stop of stops) {
          stop();
        }
        this.held.get(column)?.stopListening();
        resize.cancel();
        this.held.delete(column);
      },
    });
    return resize;
  }

  hostConnected(): void {}

  /** A drawing starts: the handles it draws are counted afresh. */
  hostUpdate(): void {
    this.drawn = new Set();
  }

  hostUpdated(): void {
    for (const [column, held] of [...this.held]) {
      if (!this.drawn.has(column)) {
        // The handle goes: its column is hidden, or no width can change.
        held.release();
        continue;
      }
      const mode = held.resize.state.get();
      if (mode !== held.mode) {
        held.stopListening();
        held.mode = mode;
        held.stopListening = this.listen(column, held);
      }
      if (held.moved) {
        held.moved = mode === "dragging";
        const strip = this.findCell(column)?.querySelector(".strip");
        if (strip != null) {
          reveal(strip);
        }
      }
    }
  }

  hostDisconnected(): void {
    for (const held of [...this.held.values()]) {
      held.release();
    }
  }

  private findCell(column: string): HTMLElement | null {
    const id = `heading:${column}`;
    return (
      [
        ...this.host.renderRoot.querySelectorAll<HTMLElement>(
          "th[data-control]",
        ),
      ].find((cell) => cell.dataset.control === id) ?? null
    );
  }

  /** What the page is listened to for in one mode; its answer stops it. */
  private listen(column: string, { resize, mode }: Held): () => void {
    const listening = new AbortController();
    const { signal } = listening;
    if (mode === "dragging") {
      window.addEventListener(
        "pointermove",
        ({ clientX }) => resize.pointerMove(clientX),
        { signal },
      );
      window.addEventListener(
        "pointerup",
        ({ clientX }) => resize.pointerUp(clientX),
        { signal },
      );
      window.addEventListener("pointercancel", resize.cancel, { signal });
    }
    const cell = this.findCell(column);
    if (mode === "placing" && cell !== null) {
      const strip = cell.querySelector(".strip");
      const row = cell.closest("tr");
      window.addEventListener(
        "pointerdown",
        (event) => {
          const [pressed] = event.composedPath();
          if (
            !isPrimaryPress(event) ||
            (pressed instanceof Node && strip?.contains(pressed))
          ) {
            return;
          }
          if (row === null || !isInHeaderRow(row, event)) {
            resize.place(null);
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          swallowNextClick();
          const { left, right } = cell.getBoundingClientRect();
          const isRightToLeft = getComputedStyle(cell).direction === "rtl";
          resize.place(
            isRightToLeft ? right - event.clientX : event.clientX - left,
          );
        },
        { capture: true, signal },
      );
      window.addEventListener(
        "keydown",
        (event) => {
          const [target] = event.composedPath();
          if (
            event.key === "Escape" &&
            target instanceof Node &&
            cell.contains(target)
          ) {
            resize.cancel();
          }
        },
        { capture: true, signal },
      );
      cell.addEventListener(
        "focusout",
        ({ relatedTarget }) => {
          if (
            cell.ownerDocument.hasFocus() &&
            !(relatedTarget instanceof Node && cell.contains(relatedTarget))
          ) {
            resize.cancel();
          }
        },
        { signal },
      );
    }
    return () => listening.abort();
  }
}
