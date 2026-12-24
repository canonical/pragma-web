import { memo, type ReactElement, useId } from "react";
import {
  useDataViewsValue,
  useIsHydrated,
} from "../../../../../../../hooks/index.js";
import { readFieldName } from "../../../../../../../utils/index.js";
import { useRowName } from "../../hooks/index.js";
import { BodyCell } from "../BodyCell/index.js";
import { SelectionCell } from "../SelectionCell/index.js";
import type { RowProps } from "./types.js";

const componentCssClassName = "ds data-table-row";

/**
 * One data row, re-rendered only for its own selection or a new column
 * model, on the table's shared tracks.
 *
 * @implements ds:apps.subcomponent.data_table-row
 */
const Row = <TRow extends object>({
  provider,
  channels,
  columns,
  selectable,
  getRowLabel,
  readApplicability,
  position,
  gap,
  ref,
  className,
  style,
  ...rest
}: RowProps<TRow>): ReactElement => {
  const selected = useDataViewsValue(channels.selected);
  const hydrated = useIsHydrated();
  // The row is named by its header's cell where a column heads it, so a
  // reader hears the record before each of its other cells.
  const headerId = useId();
  const header = columns.find((column) => column.rowHeader === true);
  const { name, fromHeader } = useRowName(
    channels,
    header === undefined ? null : readFieldName(header),
    readApplicability,
    { getRowLabel, drawsCell: header?.cell !== undefined },
  );
  return (
    // aria-selected only where selection works: offered, and scripts run.
    // It agrees with the row's checkbox, as both read this one channel, and
    // the stylesheet tints the row by it.
    <tr
      {...rest}
      ref={ref}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      aria-selected={selectable && hydrated ? selected : undefined}
      aria-rowindex={position}
      // Named by its header where the header's text is the name; by the
      // fallback otherwise, and not at all where no column heads it.
      aria-labelledby={fromHeader ? headerId : undefined}
      aria-label={header === undefined || fromHeader ? undefined : name}
      style={gap === undefined ? style : { ...style, marginBlockStart: gap }}
    >
      {selectable ? (
        <SelectionCell
          provider={provider}
          channels={channels}
          selected={selected}
          name={name}
        />
      ) : null}
      {columns.map((column) => (
        <BodyCell
          key={column.id}
          {...(column === header ? { id: headerId } : {})}
          channels={channels}
          column={column}
          // A declared column without a field is over none: its cell is
          // handed the record, and no value.
          field={column.field}
          readApplicability={readApplicability}
        />
      ))}
    </tr>
  );
};

export default memo(Row) as typeof Row;
