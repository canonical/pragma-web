import { assertInvariant } from "../assertion/index.js";
import buildColumnTemplate from "./buildColumnTemplate.js";
import resolveColumns from "./resolveColumns.js";
import type {
  ColumnSizing,
  ResolvedColumn,
  TableGeometry,
  TableGeometryConfig,
} from "./types.js";

/** A record's own entry, never one it inherits: a column may be named "constructor". */
const readOwn = <TValue>(
  record: Readonly<Record<string, TValue>>,
  id: string,
): TValue | undefined => (Object.hasOwn(record, id) ? record[id] : undefined);

/**
 * Give a flexible last column whatever width the others leave, up to its
 * own maximum: its trailing edge is the table's, so it grows and shrinks as
 * the columns before it do. Space past a capped or a fixed last column is
 * the table's and stays empty.
 */
const fillLast = (
  columns: readonly ResolvedColumn[],
  available: number,
  sizing: ColumnSizing | undefined,
): readonly ResolvedColumn[] => {
  const last = columns.at(-1);
  if (last === undefined || sizing?.kind !== "flex") return columns;
  const spare =
    available - columns.reduce((total, { width }) => total + width, 0);
  const width = Math.min(
    last.width + spare,
    sizing.maxPx ?? Number.POSITIVE_INFINITY,
  );
  return width > last.width
    ? [...columns.slice(0, -1), { id: last.id, width }]
    : columns;
};

/**
 * The width of each shown column, and the grid's track list, from the space
 * the table has. The binding measures; this divides. Pure.
 *
 * Before the table is measured the tracks are the declared ones, so a
 * server draws them too, and each width is the least the column takes. A
 * live preview takes its column's place before the last one is filled, so
 * the last column follows the edge as it moves.
 *
 * @param config - The columns, their layout and the space they share.
 * @returns The widths and the track list.
 * @throws When a column was never declared to the layout.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function resolveTableGeometry({
  columns,
  layout,
  interaction,
  available,
  reserved,
}: TableGeometryConfig): TableGeometry {
  const tracks = columns.map((id) => ({
    id,
    sizing: assertInvariant(
      readOwn(layout.overrides, id) ?? readOwn(layout.declared, id),
      `the layout declares the column "${id}"`,
    ),
  }));
  const space = available === null ? null : Math.max(0, available - reserved);
  const resolved = resolveColumns(tracks, space ?? 0);
  const fill = (widths: readonly ResolvedColumn[]) =>
    space === null ? widths : fillLast(widths, space, tracks.at(-1)?.sizing);
  const live =
    interaction.status === "resizing"
      ? resolved.map((column) =>
          column.id === interaction.columnId
            ? { id: column.id, width: interaction.previewWidth }
            : column,
        )
      : resolved;
  return {
    widths: fill(resolved).map(({ width }) => width),
    template:
      columns.length === 0
        ? null
        : buildColumnTemplate(tracks, space === null ? null : fill(live)),
  };
}
