import type { Machine } from "./types.js";

/**
 * Names a machine for its selection checkbox: by host.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readHostName(row: Machine): string {
  return row.name;
}
