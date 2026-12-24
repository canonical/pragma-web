import { VirtualBody } from "./common/VirtualBody/index.js";
import { VIRTUALIZED } from "./constants.js";
import type {
  DataTableVirtualization,
  VirtualizedDescriptor,
  VirtualRowsConfig,
} from "./types.js";

/**
 * Describe a table that mounts only the rows near its viewport.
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
  const descriptor: VirtualizedDescriptor = Object.freeze({
    [VIRTUALIZED]: Object.freeze({ body: VirtualBody, estimatedRowHeight }),
  });
  // An application reads nothing of it: the type it sees is a brand alone.
  return descriptor as unknown as DataTableVirtualization;
}
