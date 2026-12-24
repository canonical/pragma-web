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
 * A table's widths: its own measured, less what the cells beside its columns
 * take, shared out by the core. Until it is measured the tracks are the
 * declared ones, which a server draws too. The tracks are also written on the
 * table as they move, so an edge that is dragged draws no row; the host is
 * updated once the widths at rest differ.
 */
export default class GeometryController implements ReactiveController {
  /** Each shown column's width at rest, once measured. */
  widths: readonly number[] = [];
  private available: number | null = null;
  private reserved = 0;
  private table: HTMLElement | null = null;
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
    return this.resolve()?.template ?? undefined;
  }

  hostConnected(): void {}

  hostUpdated(): void {
    const table = this.host.renderRoot.querySelector("table");
    const reading = this.read();
    if (isServer || !this.host.isConnected || reading === undefined) {
      return;
    }
    if (table !== this.table) {
      this.sizes?.disconnect();
      this.table = table;
      if (table !== null) {
        this.available = table.clientWidth;
        this.sizes = this.observeSizes(table);
      }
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
    this.release?.();
    this.release = undefined;
    this.followed = undefined;
  }

  /** The table, and the header's cells beside the columns, as they resize. */
  private observeSizes(table: HTMLElement): ResizeObserver | undefined {
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const sizes = new ResizeObserver((entries) => {
      for (const { target, contentRect } of entries) {
        if (target === this.table) {
          this.available = contentRect.width;
        }
      }
      this.write();
    });
    sizes.observe(table);
    for (const cell of table.querySelectorAll(RESERVED)) {
      sizes.observe(cell);
    }
    return sizes;
  }

  private resolve(): ReturnType<typeof resolveTableGeometry> | undefined {
    const reading = this.read();
    if (reading === undefined) {
      return undefined;
    }
    return resolveTableGeometry({
      columns: reading.columns,
      layout: reading.geometry.layout.get(),
      interaction: reading.geometry.interaction.state.get(),
      available: this.available,
      reserved: this.reserved,
    });
  }

  private write(): void {
    const { table } = this;
    if (table === null) {
      return;
    }
    let reserved = 0;
    for (const cell of table.querySelectorAll<HTMLElement>(RESERVED)) {
      reserved += cell.offsetWidth;
    }
    this.reserved = reserved;
    const resolved = this.resolve();
    if (resolved === undefined) {
      return;
    }
    if (resolved.template === null) {
      table.style.removeProperty(TRACKS);
    } else {
      table.style.setProperty(TRACKS, resolved.template);
    }
    if (!areListsEqual(resolved.widths, this.widths, Object.is)) {
      this.widths = resolved.widths;
      this.host.requestUpdate();
    }
  }
}
