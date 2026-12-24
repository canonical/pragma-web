import { VIRTUALIZED } from "./constants.js";
import type {
  DataTableVirtualization,
  VirtualRowsConfig,
  VirtualTable,
} from "./types.js";
import VirtualBodyController from "./VirtualBodyController.js";

/**
 * Describe a table that mounts only the rows near its viewport, however many
 * rows its result holds.
 *
 * ```ts
 * const virtualization = virtualizeRows({ estimatedRowHeight: 24 });
 *
 * html`<ds-data-views-table
 *   label="Machines"
 *   .columns=${columns}
 *   .virtualization=${virtualization}
 * ></ds-data-views-table>`;
 * ```
 *
 * The result is an immutable descriptor, not a running virtualizer: every
 * table given it keeps its own viewport, measurements and focus, so one
 * descriptor serves any number of tables.
 *
 * @param config - The height a row is placed at until it is measured.
 * @returns What a table takes as `virtualization`.
 * @throws When that height is not a positive number.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default function virtualizeRows({
  estimatedRowHeight,
}: VirtualRowsConfig): DataTableVirtualization {
  if (!Number.isFinite(estimatedRowHeight) || estimatedRowHeight <= 0) {
    throw new Error(
      "virtualizeRows requires a positive estimatedRowHeight, in pixels",
    );
  }
  return Object.freeze({
    [VIRTUALIZED]: Object.freeze({
      createBody: (table: VirtualTable) =>
        new VirtualBodyController(table, estimatedRowHeight),
    }),
  });
}
