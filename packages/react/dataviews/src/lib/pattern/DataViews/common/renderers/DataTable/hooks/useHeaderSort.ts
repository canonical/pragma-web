import type {
  RowRecord,
  SchemaFieldDefinition,
  SortDirection,
} from "@canonical/dataviews-core";
import { createSortControls } from "@canonical/dataviews-core/bindings";
import { useMemo } from "react";
import {
  useDataViewsValue,
  useMachine,
  useRedrawOnDestinationInputs,
  useStableCallback,
} from "../../../../../../hooks/index.js";
import { readFieldName } from "../../../../../../utils/index.js";
import type { UseHeaderSortProps, UseHeaderSortResult } from "./types.js";

/**
 * The table header row's sort, as the core's ordering machine has it: what
 * each column shows of the ordering in force, the one column that claims it,
 * the reason beside the column a refused activation was on, where a column's
 * link leads without scripting, and the actions every header shares.
 *
 * A header hands back only its column's id, and the field is read from the
 * columns shown now, so the two can never disagree: a header acting after
 * its column left the arrangement changes nothing. Each action is held
 * behind one identity, so the header row's re-renders reach no column's menu.
 */
export default function useHeaderSort<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(...[scope, columns]: UseHeaderSortProps<TFields, TRow>): UseHeaderSortResult {
  const config = useMemo(() => ({ columns }), [columns]);
  const controls = useMachine(createSortControls<TFields, TRow>, scope, config);
  const { stated, places, primary, refusal } = useDataViewsValue(
    controls.state,
  );
  // The fields the reader's own ordering names, which a menu can remove.
  const statedFields = useMemo(
    () => new Set(stated.map(({ field }) => field)),
    [stated],
  );

  /** What a change names: a column shown now and its field, or null. */
  const findPressed = (columnId: string) => {
    const column = columns.get().shown.find(({ id }) => id === columnId);
    return column === undefined
      ? null
      : { column: columnId, field: readFieldName(column) };
  };
  const sortColumn = useStableCallback(
    (columnId: string, additive: boolean) => {
      const pressed = findPressed(columnId);
      if (pressed !== null) {
        controls.change({ kind: "cycle", ...pressed, additive });
      }
    },
  );
  const placeColumn = useStableCallback(
    (columnId: string, direction: SortDirection) => {
      const pressed = findPressed(columnId);
      if (pressed !== null) {
        controls.change({ kind: "place", ...pressed, direction });
      }
    },
  );
  const removeFromSort = useStableCallback((columnId: string) => {
    const pressed = findPressed(columnId);
    if (pressed !== null) controls.change({ kind: "remove", ...pressed });
  });

  // A header's link carries the open view and the adapter's other
  // parameters, which move without the query: the header row redraws when
  // either does.
  useRedrawOnDestinationInputs(scope.provider);

  return {
    places,
    primaryColumnId: primary,
    stated: statedFields,
    readReason: (columnId) =>
      refusal?.column === columnId ? refusal.text : null,
    spellDestination: (columnId) => {
      const pressed = findPressed(columnId);
      return pressed === null
        ? null
        : controls.spellHref({ kind: "cycle", ...pressed });
    },
    sortColumn,
    placeColumn,
    removeFromSort,
    clearRefusal: controls.dismissRefusal,
  };
}
