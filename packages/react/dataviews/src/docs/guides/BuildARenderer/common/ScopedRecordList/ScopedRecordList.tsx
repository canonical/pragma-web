import type {
  FieldNameOf,
  RowRecord,
  SchemaFieldDefinition,
  SortDirection,
} from "@canonical/dataviews-core";
import {
  createRowScopes,
  listDisplayEntries,
  resolveDisplayStatus,
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { type ReactElement, useEffect, useMemo, useState } from "react";
import { useDataViewsValue } from "../../../../../lib/hooks/index.js";
import { useIsScripted } from "../../hooks/index.js";
import { ListStatus } from "../ListStatus/index.js";
import { RecordItem } from "../RecordItem/index.js";
import type { ScopedRecordListProps } from "./types.js";

/** The row scopes observe no single field: each item reads its whole record. */
const NO_FIELDS: readonly string[] = [];

const componentCssClassName = "ds record-list";

/**
 * The list over a scope it is handed: the status, a checkbox per record, and
 * a sort the source can run. It does not observe; whoever hands it the scope
 * does — the standalone list, or the DataViews root.
 *
 * @implements ds:apps.subcomponent.record_list
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default function ScopedRecordList<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  scope,
  label,
  nameRecord,
  selectable = false,
  sortBy,
  messages,
  labels,
  className,
  ...rest
}: ScopedRecordListProps<TFields, TRow>): ReactElement {
  const words = useMemo(() => resolveMessages(messages), [messages]);
  // The collection's names, with the application's labels over them.
  const { noun } = useMemo(
    () =>
      resolveLabels<readonly SchemaFieldDefinition[], TRow>(
        scope.collection,
        labels,
      ),
    [scope.collection, labels],
  );
  const scripted = useIsScripted();
  // One scope per row, built during render and observed from an effect, so
  // a render React throws away leaves nothing subscribed.
  const scopes = useMemo(
    () =>
      createRowScopes({
        answer: scope.store.answer.state,
        selection: scope.store.selection.state,
        fields: NO_FIELDS,
      }),
    [scope.store],
  );
  useEffect(() => scopes.observe(), [scopes]);
  const query = useDataViewsValue(scope.store.query.state);
  const answer = useDataViewsValue(scope.store.answer.state);
  const ids = useDataViewsValue(scopes.ids);
  const status = resolveDisplayStatus(query, answer);
  const entries = listDisplayEntries({ rowIds: ids, status });
  // Why the last sort changed nothing, in the source's words.
  const [refused, setRefused] = useState<readonly string[] | null>(null);
  // Offer only what the source declares it can sort by.
  const sortable = scope.capabilities.sort.fields.find(
    (field) => field === sortBy?.field,
  );
  const applied = query.slice.sort.find(
    (term) => term.field === sortable,
  )?.direction;
  const sort = (
    field: FieldNameOf<TFields>,
    direction: SortDirection,
  ): void => {
    const refusals = scope.store.query.setSort([{ field, direction }]);
    setRefused(
      refusals.length === 0 ? null : refusals.map(({ reason }) => reason),
    );
  };
  return (
    <section
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      aria-label={label}
      aria-busy={answer.pendingRequestId !== null}
    >
      {scripted && sortBy !== undefined && sortable !== undefined ? (
        <fieldset>
          <legend>{sortBy.label}</legend>
          <button
            type="button"
            aria-pressed={applied === "asc"}
            onClick={() => sort(sortable, "asc")}
          >
            {words.sortAscending}
          </button>
          <button
            type="button"
            aria-pressed={applied === "desc"}
            onClick={() => sort(sortable, "desc")}
          >
            {words.sortDescending}
          </button>
          <p role="status">
            {refused === null ? null : words.sortRefused(refused)}
          </p>
        </fieldset>
      ) : null}
      {status === null ? null : (
        <ListStatus status={status} messages={words} noun={noun} />
      )}
      <ul>
        {entries.map((entry) =>
          entry.kind === "record" ? (
            <RecordItem
              key={entry.id}
              channels={scopes.readRow(entry.rowId)}
              selection={scope.store.selection}
              nameRecord={nameRecord}
              selectable={selectable && scripted}
              messages={words}
            />
          ) : null,
        )}
      </ul>
    </section>
  );
}
