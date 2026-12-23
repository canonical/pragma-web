import type { ResultGroupState } from "@canonical/dataviews-core";
import { Fragment, memo, type ReactElement } from "react";
import { useDataViewsValue } from "../../../hooks/index.js";
import { useVirtualRows } from "../../hooks/index.js";
import type { VirtualBodyProps } from "./types.js";

const componentCssClassName = "ds data-table-body";

/** The result's row model: a part of the result, never one built. */
const readRows = ({ rows }: Pick<ResultGroupState<object>, "rows">) => rows;

/**
 * The table's body, virtualized: the entries near the viewport at their
 * logical positions, with the space of the rest as its padding and as the
 * top margin of a later run's first row. It is busy while its rows are
 * being measured.
 *
 * @implements ds:apps.subcomponent.data_table-body
 */
const VirtualBody = ({
  entries,
  renderEntry,
  result,
  estimatedRowHeight,
  tracks,
}: VirtualBodyProps): ReactElement => {
  const model = useDataViewsValue(result, { select: readRows });
  const { mounted, body, readRowRef, onFocus, onBlur } = useVirtualRows(
    entries,
    estimatedRowHeight,
    model,
    { tracks },
  );
  const { rows, before, after, measuring } = mounted;
  return (
    <tbody
      ref={body}
      className={componentCssClassName}
      aria-busy={measuring}
      style={
        before === 0 && after === 0
          ? undefined
          : {
              paddingBlockStart: before === 0 ? undefined : before,
              paddingBlockEnd: after === 0 ? undefined : after,
            }
      }
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {rows.map(({ entry, gap }) => (
        <Fragment key={entry.id}>
          {renderEntry(entry, {
            ref: readRowRef(entry.id),
            position: entry.index,
            gap: gap === 0 ? undefined : gap,
          })}
        </Fragment>
      ))}
    </tbody>
  );
};

export default memo(VirtualBody) as typeof VirtualBody;
