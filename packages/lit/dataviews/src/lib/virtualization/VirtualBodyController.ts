import type { DisplayEntry } from "@canonical/dataviews-core/bindings";
import {
  createVirtualRows,
  type MountedRows,
  type VirtualRows,
} from "@canonical/dataviews-core/virtualization";
import { isServer, type ReactiveController } from "lit";
import type { VirtualBody, VirtualDrawing, VirtualTable } from "./types.js";

/** A row on the page: the entry it shows, and what says that it left. */
type Attached = { readonly id: string; readonly detach: () => void };

/**
 * One table's virtual body: the core's virtual rows, and the browser work
 * that feeds them. What holds the row group is the viewport. One resize
 * observer reports the viewport's size and every mounted row's, and the row
 * that holds the focus stays mounted wherever the viewport goes.
 *
 * A server, and the drawing that takes over its page, draw every row: the
 * whole window is what a reader without scripts gets, and the rows are
 * narrowed once the viewport is measured.
 */
export default class VirtualBodyController
  implements ReactiveController, VirtualBody
{
  private readonly rows: VirtualRows;
  /** The entry of every row element on the page. */
  private readonly attached = new Map<Element, Attached>();
  private drawn: MountedRows | undefined;
  private drawing: VirtualDrawing | undefined;
  private observer: ResizeObserver | undefined;
  private body: HTMLTableSectionElement | undefined;
  private stopFollowing: (() => void) | undefined;

  /**
   * @param table - The table the body is made for.
   * @param estimatedRowHeight - The height a row is placed at until it is
   * measured, in pixels.
   */
  constructor(
    private readonly table: VirtualTable,
    estimatedRowHeight: number,
  ) {
    this.rows = createVirtualRows({
      estimatedRowHeight,
      canMeasure: typeof ResizeObserver !== "undefined",
    });
    table.host.addController(this);
    if (table.host.isConnected) {
      this.hostConnected();
    }
  }

  read(entries: readonly DisplayEntry[], drawing: VirtualDrawing): MountedRows {
    // Set while drawing, so the rows always are the entries drawn.
    this.rows.setEntries(entries);
    this.drawing = drawing;
    this.drawn =
      isServer || !this.table.isScripted()
        ? this.rows.readAll()
        : this.rows.get();
    return this.drawn;
  }

  release(): void {
    this.table.host.removeController(this);
    this.hostDisconnected();
  }

  hostConnected(): void {
    this.stopFollowing ??= this.rows.subscribe(() =>
      this.table.host.requestUpdate(),
    );
  }

  hostDisconnected(): void {
    this.stopFollowing?.();
    this.stopFollowing = undefined;
    this.unwatch();
    for (const { detach } of this.attached.values()) {
      detach();
    }
    this.attached.clear();
  }

  /** After each drawing: its rows are attached, placed and taken in. */
  hostUpdated(): void {
    const body = this.table.readBody();
    const { drawn, drawing } = this;
    if (body === null || drawn === undefined || drawing === undefined) {
      this.unwatch();
      return;
    }
    if (body !== this.body) {
      this.watch(body);
    }
    this.attach(body, drawn);
    this.place();
    const start = this.rows.settle({ drawn, ...drawing });
    if (start !== null) {
      this.scrollTo(start);
    }
    // Drawn again before the browser paints, where the rows moved on.
    if (this.table.isScripted() && this.rows.get() !== drawn) {
      this.table.host.requestUpdate();
    }
  }

  /** The viewport that scrolls: what holds the row group. */
  private get viewport(): HTMLElement | null {
    return this.body?.parentElement ?? null;
  }

  /**
   * The header sticks to the viewport's top and the rows show beneath it:
   * the entries in view start where the scroll does, in a viewport one
   * header shorter.
   */
  private readonly place = (): void => {
    const { body, viewport } = this;
    if (body !== undefined && viewport !== null) {
      this.rows.place(
        viewport.scrollTop,
        viewport.clientHeight - body.offsetTop,
      );
    }
  };

  private scrollTo(start: number): void {
    const { viewport } = this;
    if (viewport !== null) {
      viewport.scrollTop = start;
      this.place();
    }
  }

  /** The rows as drawn, in order, each told to the core as it comes or goes. */
  private attach(body: HTMLTableSectionElement, { rows }: MountedRows): void {
    const elements = [...body.children];
    const kept = new Set<Element>(elements);
    for (const [element, { detach }] of this.attached) {
      if (!kept.has(element)) {
        this.observer?.unobserve(element);
        detach();
        this.attached.delete(element);
      }
    }
    const active = (body.getRootNode() as ShadowRoot | Document).activeElement;
    for (const [at, element] of elements.entries()) {
      const id = rows[at]?.entry.id;
      const held = this.attached.get(element);
      if (id === undefined || held?.id === id) {
        continue;
      }
      held?.detach();
      this.attached.set(element, { id, detach: this.rows.attach(id) });
      this.observer?.observe(element);
      // A row can hold the focus before it is attached: a control focused
      // as scripts took over, or a row drawn again by another element.
      if (element.contains(active)) {
        this.rows.retain(id);
      }
    }
  }

  /** Follow one row group: its viewport's scroll and size, and its focus. */
  private watch(body: HTMLTableSectionElement): void {
    this.unwatch();
    this.body = body;
    const viewport = body.parentElement;
    if (viewport === null) {
      return;
    }
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver((records) => this.measure(records));
    this.observer = observer;
    observer?.observe(viewport);
    for (const element of this.attached.keys()) {
      observer?.observe(element);
    }
    const retain = (event: FocusEvent): void => {
      // The body's own row: never a row of a table inside a cell.
      const row = [...body.children].find((one) =>
        one.contains(event.target as Node),
      );
      const id = row === undefined ? undefined : this.attached.get(row)?.id;
      if (id !== undefined) {
        this.rows.retain(id);
      }
    };
    // Focus that leaves the body lets its row go. Focus that leaves the
    // window has not left the body, and the row waits for its return.
    const letGo = (event: FocusEvent): void => {
      if (
        !body.contains(event.relatedTarget as Node | null) &&
        body.ownerDocument.hasFocus()
      ) {
        this.rows.retain(null);
      }
    };
    viewport.addEventListener("scroll", this.place);
    body.addEventListener("focusin", retain);
    body.addEventListener("focusout", letGo);
    this.unwatch = () => {
      viewport.removeEventListener("scroll", this.place);
      body.removeEventListener("focusin", retain);
      body.removeEventListener("focusout", letGo);
      observer?.disconnect();
      this.observer = undefined;
      this.body = undefined;
      this.unwatch = () => undefined;
    };
  }

  private unwatch: () => void = () => undefined;

  /** The resize observer's report: the rows' heights, and one row's width. */
  private measure(records: readonly ResizeObserverEntry[]): void {
    const sizes: [string, number][] = [];
    let rowWidth: number | null = null;
    for (const record of records) {
      const id = this.attached.get(record.target)?.id;
      // A record without a box reports nothing to measure.
      const box = record.borderBoxSize.at(0);
      if (id !== undefined && box !== undefined) {
        sizes.push([id, box.blockSize]);
        rowWidth = box.inlineSize;
      }
    }
    const start = this.rows.measure(sizes, rowWidth);
    if (start !== null) {
      this.scrollTo(start);
    }
    // The viewport's own size may be what was reported.
    this.place();
  }
}
