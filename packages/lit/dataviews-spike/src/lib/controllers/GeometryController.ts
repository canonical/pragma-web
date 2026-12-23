import {
  areListsEqual,
  type ColumnControls,
  resolveTableGeometry,
} from "@canonical/dataviews-core/bindings";
import { isServer, type ReactiveController, type ReactiveElement } from "lit";

type Geometry = ReturnType<ColumnControls["state"]["get"]>["geometry"];

/**
 * A table's widths: its container measured, less what the cells beside its
 * columns take, divided by the core. The tracks are written on the table, so
 * a moving edge draws no row; the host draws again once widths came to rest.
 */
export default class GeometryController implements ReactiveController {
  /** Each shown column's, once measured. */
  widths: readonly number[] = [];
  private available: number | null = null;
  private reserved = 0;
  private table: HTMLElement | null = null;
  private followed: Geometry | undefined;
  private release: (() => void) | undefined;
  private readonly sizes: ResizeObserver | undefined;

  constructor(
    private readonly host: ReactiveElement,
    private readonly read: () => ReturnType<ColumnControls["state"]["get"]>,
  ) {
    host.addController(this);
    if (!isServer) {
      this.sizes = new ResizeObserver((entries) => {
        for (const { target, contentRect } of entries) {
          if (target === this.table) {
            this.available = contentRect.width;
          }
        }
        this.write();
      });
    }
  }

  /** The tracks as declared, before anything is measured. */
  get template(): string {
    return this.resolve().template ?? "";
  }

  hostUpdated(): void {
    const table = this.host.renderRoot.querySelector("table");
    if (table === null || !this.host.isConnected) {
      return;
    }
    if (table !== this.table) {
      this.table = table;
      this.sizes?.observe(table);
      // Named by the row: the header's cells beside the columns.
      for (const cell of table.querySelectorAll("thead [data-reserved]")) {
        this.sizes?.observe(cell);
      }
    }
    const { geometry } = this.read();
    if (geometry !== this.followed) {
      this.release?.();
      this.followed = geometry;
      const releases = [geometry.layout, geometry.interaction.state].map(
        (channel) => channel.subscribe(() => this.write()),
      );
      this.release = () => {
        for (const release of releases) {
          release();
        }
      };
    }
    this.write();
  }

  hostDisconnected(): void {
    this.sizes?.disconnect();
    this.table = null;
    this.release?.();
    this.release = undefined;
    this.followed = undefined;
  }

  private resolve() {
    const { geometry, shown } = this.read();
    return resolveTableGeometry({
      columns: shown.map(({ id }) => id),
      layout: geometry.layout.get(),
      interaction: geometry.interaction.state.get(),
      available: this.available,
      reserved: this.reserved,
    });
  }

  private write(): void {
    const { table } = this;
    if (table === null) {
      return;
    }
    this.reserved = 0;
    for (const cell of table.querySelectorAll<HTMLElement>(
      "thead [data-reserved]",
    )) {
      this.reserved += cell.offsetWidth;
    }
    const { template, widths } = this.resolve();
    table.style.setProperty("--columns", template ?? "");
    if (!areListsEqual(widths, this.widths, Object.is)) {
      this.widths = widths;
      this.host.requestUpdate();
    }
  }
}
