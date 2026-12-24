import {
  areListsEqual,
  type ColumnControls,
  resolveTableGeometry,
} from "@canonical/dataviews-core/bindings";
import { isServer, type ReactiveController, type ReactiveElement } from "lit";

type Geometry = ReturnType<ColumnControls["state"]["get"]>["geometry"];

/** What the controller reads of the table as it stands. */
type Reading = {
  readonly geometry: Geometry;
  /** The ids of the columns shown, in order. */
  readonly columns: readonly string[];
};

/** The custom property the shared sheet lays every row's tracks out by. */
const TRACKS = "--data-table-columns";

/**
 * The header's cells beside the columns: the one that selects every row and
 * the one that holds the settings, by the classes the shared sheet styles.
 */
const RESERVED =
  "thead .ds.data-table-select-all-cell, thead .ds.data-table-settings-cell";

/**
 * The width a table has for its tracks, in whole pixels: inside its padding,
 * and beside a scrollbar.
 */
const readRoom = (table: HTMLElement): number => {
  const { paddingLeft, paddingRight } = getComputedStyle(table);
  return (
    table.clientWidth -
    (Number.parseFloat(paddingLeft) || 0) -
    (Number.parseFloat(paddingRight) || 0)
  );
};

/**
 * A table's widths: its own measured, less what the cells beside its columns
 * take, shared out by the core. Until it is measured the tracks are the
 * declared ones, which a server draws too. The tracks are also written on the
 * table as they move, so an edge that is dragged draws no row; the host is
 * updated once the widths at rest differ.
 *
 * What is measured never depends on the widths written, whatever sheets the
 * page has: a cell beside the columns can stand in a column's track, and a
 * table can be as wide as its tracks make it. So the table is measured with
 * the declared tracks on it, the solved ones written back in the same task,
 * and only as it or such a cell comes, goes or is resized. A drawing alone
 * measures nothing, so the widths it asks for cannot ask for another.
 */
export default class GeometryController implements ReactiveController {
  /** Each shown column's width at rest, once measured. */
  widths: readonly number[] = [];
  private available: number | null = null;
  private reserved = 0;
  private table: HTMLElement | null = null;
  /** The header's cells beside the columns, as last drawn. */
  private cells: readonly HTMLElement[] = [];
  /** The table's exact width, as the observer last reported it. */
  private reported: number | undefined;
  /** Whether the table was seen to be as wide as its tracks make it. */
  private isSizedByTracks = false;
  private followed: Geometry | undefined;
  private release: (() => void) | undefined;
  private sizes: ResizeObserver | undefined;

  /**
   * @param host - The table's element.
   * @param read - Reads the geometry and the columns shown; undefined while
   * the table draws nothing.
   */
  constructor(
    private readonly host: ReactiveElement,
    private readonly read: () => Reading | undefined,
  ) {
    host.addController(this);
  }

  /** The tracks as they stand; undefined with no columns. */
  get template(): string | undefined {
    return this.resolve(this.available)?.template ?? undefined;
  }

  hostConnected(): void {}

  hostUpdated(): void {
    const table = this.host.renderRoot.querySelector("table");
    const reading = this.read();
    if (isServer || !this.host.isConnected || reading === undefined) {
      return;
    }
    const cells = [...(table?.querySelectorAll<HTMLElement>(RESERVED) ?? [])];
    if (table !== this.table || !areListsEqual(cells, this.cells, Object.is)) {
      this.attach(table, cells);
    }
    if (reading.geometry !== this.followed) {
      this.release?.();
      this.followed = reading.geometry;
      const releases = [
        reading.geometry.layout,
        reading.geometry.interaction.state,
      ].map((channel) => channel.subscribe(() => this.write()));
      this.release = () => {
        for (const stop of releases) {
          stop();
        }
      };
    }
    this.write();
  }

  hostDisconnected(): void {
    this.sizes?.disconnect();
    this.sizes = undefined;
    this.table = null;
    this.cells = [];
    this.release?.();
    this.release = undefined;
    this.followed = undefined;
  }

  /** Follow the table and the cells drawn, and measure them as they stand. */
  private attach(
    table: HTMLElement | null,
    cells: readonly HTMLElement[],
  ): void {
    if (table !== this.table) {
      this.reported = undefined;
      this.isSizedByTracks = false;
    }
    this.table = table;
    this.cells = cells;
    this.sizes?.disconnect();
    this.sizes = undefined;
    if (table === null) {
      return;
    }
    this.measure(table);
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const sizes = new ResizeObserver((entries) => {
      for (const { target, contentRect } of entries) {
        if (target === table) {
          this.reported = contentRect.width;
        }
      }
      // The declared tracks can be shorter than an edge held out: a table
      // scrolled past their end would come back scrolled less.
      const { scrollLeft, scrollTop } = table;
      this.measure(table);
      this.write();
      table.scrollLeft = scrollLeft;
      table.scrollTop = scrollTop;
    });
    for (const element of [table, ...cells]) {
      sizes.observe(element);
    }
    this.sizes = sizes;
  }

  /**
   * Measure the table with its declared tracks on it, which are left there:
   * `write` follows. The width reported is the exact one, and is taken until
   * the table is seen to change its width with its tracks: from then on only
   * the width beside the declared tracks is, since the other is an answer to
   * the widths written before.
   */
  private measure(table: HTMLElement): void {
    const written = getComputedStyle(table).width;
    this.put(table, this.resolve(null)?.template);
    if (getComputedStyle(table).width !== written) {
      this.isSizedByTracks = true;
    }
    const exact = this.isSizedByTracks ? undefined : this.reported;
    this.available = exact ?? readRoom(table);
    this.reserved = this.cells.reduce(
      (total, { offsetWidth }) => total + offsetWidth,
      0,
    );
  }

  private resolve(
    available: number | null,
  ): ReturnType<typeof resolveTableGeometry> | undefined {
    const reading = this.read();
    if (reading === undefined) {
      return undefined;
    }
    return resolveTableGeometry({
      columns: reading.columns,
      layout: reading.geometry.layout.get(),
      interaction: reading.geometry.interaction.state.get(),
      available,
      reserved: this.reserved,
    });
  }

  private put(table: HTMLElement, template: string | null | undefined): void {
    if (template == null) {
      table.style.removeProperty(TRACKS);
    } else {
      table.style.setProperty(TRACKS, template);
    }
  }

  private write(): void {
    const { table } = this;
    const resolved = this.resolve(this.available);
    if (table === null || resolved === undefined) {
      return;
    }
    this.put(table, resolved.template);
    if (!areListsEqual(resolved.widths, this.widths, Object.is)) {
      this.widths = resolved.widths;
      this.host.requestUpdate();
    }
  }
}
