import type {
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  areDisplayStatusesEqual,
  areListsEqual,
  assertColumnsOver,
  describeStatus,
  listDisplayEntries,
  readApplicability,
  resolveDisplayStatus,
} from "@canonical/dataviews-core/bindings";
import { type ReactElement, useCallback, useEffect, useMemo } from "react";
import {
  DataLabelsContext,
  MessagesContext,
  StatusItem,
} from "../../../../../common/index.js";
import {
  useDataViewsValue,
  useRowScopes,
  useStableValue,
} from "../../../../../hooks/index.js";
import {
  areDisplayFieldsEqual,
  headFields,
  readFieldName,
} from "../../../../../utils/index.js";
import { CardList, SelectAllOnPage } from "./common/index.js";
import type { ScopedDataCardsProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds data-cards";

/** Two lists naming the same fields in the same order. */
const areNamesEqual = (a: readonly string[], b: readonly string[]): boolean =>
  areListsEqual(a, b, (name, other) => name === other);

/**
 * The cards' body within its UI scope, with their words and names supplied
 * resolved: what DataCards renders, and what the connected cards render with
 * their root's. Never exported from the package.
 *
 * @note Impure: observes the provider, and its rows' scopes, while mounted.
 */
export default function ScopedDataCards<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider,
  fields,
  title,
  label,
  selectable = false,
  getRowLabel,
  renderStatus,
  messages: words,
  names: dataNames,
  className,
  ...rest
}: ScopedDataCardsProps<TFields, TRow>): ReactElement {
  assertColumnsOver(fields, provider.collection, "DataCards");
  // Each field headed: its own header, or its field's label.
  const declared = useStableValue(
    headFields(fields, dataNames),
    areDisplayFieldsEqual,
  );
  // Looked up in the held list, which holds the ids the caller's list holds:
  // one lookup names the card's heading and checks that the title names a
  // field at all.
  const heading = declared.find((field) => field.id === title);
  if (heading === undefined) {
    throw new Error(`DataCards names no field "${title}" as its title`);
  }
  // Observed for as long as the cards are mounted, as a table observes it.
  useEffect(() => provider.observe(), [provider]);
  const details = useMemo(
    () => declared.filter((field) => field.id !== title),
    [declared, title],
  );
  const names = useStableValue(declared.map(readFieldName), areNamesEqual);
  const scopes = useRowScopes(provider, names);
  const readFieldApplicability = useCallback(
    (field: string, row: TRow) => readApplicability(provider, field, row),
    [provider],
  );
  const query = useDataViewsValue(provider.store.query.state);
  const result = useDataViewsValue(provider.store.result.state);
  const status = useStableValue(
    resolveDisplayStatus(query, result),
    areDisplayStatusesEqual,
  );
  const ids = useDataViewsValue(scopes.ids);
  const entries = useMemo(
    () => listDisplayEntries({ rowIds: ids, status }),
    [ids, status],
  );
  // The core's entries: the status first, then the records it keeps.
  const records = useMemo(
    () => entries.flatMap((entry) => (entry.kind === "record" ? [entry] : [])),
    [entries],
  );
  // Null until the caller names records, so a card names itself by its
  // title. A new getRowLabel names every card anew.
  const nameRecord = useCallback(
    (row: TRow, rowId: string): string | null =>
      getRowLabel === undefined ? null : getRowLabel(row, rowId),
    [getRowLabel],
  );
  // The words' own text for a status, unless the caller renders its own.
  const describe = useCallback(
    (shown: DisplayStatus) =>
      describeStatus(shown, words, { noun: dataNames.noun }),
    [words, dataNames],
  );
  const showStatus = renderStatus ?? describe;
  return (
    <MessagesContext value={words}>
      <DataLabelsContext value={dataNames}>
        <section
          {...rest}
          className={[componentCssClassName, className]
            .filter(Boolean)
            .join(" ")}
          aria-label={label}
          aria-busy={result.pendingRequestId !== null}
        >
          {selectable ? (
            <SelectAllOnPage
              selection={provider.store.selection}
              ids={scopes.ids}
            />
          ) : null}
          {status === null ? null : (
            <StatusItem status={status} renderStatus={showStatus} />
          )}
          <CardList
            provider={provider}
            readApplicability={readFieldApplicability}
            records={records}
            readRow={scopes.readRow}
            title={heading}
            details={details}
            selectable={selectable}
            nameRecord={nameRecord}
          />
        </section>
      </DataLabelsContext>
    </MessagesContext>
  );
}
