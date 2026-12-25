<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object, TValues extends object"
>
  import type {
    DisplayStatus,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    areDisplayStatusesEqual,
    areListsEqual,
    assertColumnsOver,
    createRowScopes,
    describeStatus,
    listDisplayEntries,
    resolveDisplayStatus,
  } from "@canonical/dataviews-core/bindings";
  import { untrack } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import contentContext from "../../columns/contentContext.js";
  import type { ColumnContent, DataTableColumn } from "../../columns/types.js";
  import { StatusItem } from "../../common/StatusItem/index.js";
  import { readChannel } from "../../reactivity/index.js";
  import usePartScope from "../../scope/usePartScope.svelte.js";
  import { CardItem } from "./common/CardItem/index.js";
  import { SelectAllOnPage } from "./common/SelectAllOnPage/index.js";
  import type { CardsReach, RowLabeller } from "./common/types.js";
  import type { DataViewsCardsProps } from "./types.js";
  import "./styles.css";

  const {
    columns,
    title,
    label,
    selectable = false,
    getRowLabel,
    status: statusContent,
    children,
    provider,
    messages,
    labels,
    class: className,
    ...rest
  }: DataViewsCardsProps<TFields, TRow, TValues> = $props();

  const scope = usePartScope("DataViewsCards", () => ({
    provider,
    messages,
    labels,
  }));

  /**
   * How many of the page grid's columns a card spans, for the design
   * system's group of cards: its intrinsic grid groups columns in fours.
   */
  const CARD_SPAN = 4;

  // What the application draws in place of a value. A set that Svelte
  // follows: as a content leaves, the list read is the one without it.
  const contents = new SvelteSet<ColumnContent>();
  contentContext[1]({
    get columns() {
      return columns;
    },
    register(content) {
      contents.add(content);
      return () => {
        contents.delete(content);
      };
    },
  });
  /** Of two contents for one column, the one that started last. */
  const readContent = (columnId: string): ColumnContent | undefined =>
    [...contents].findLast((content) => content.column === columnId);
  const reach: CardsReach = { scope, readContent };

  /** A column's heading: its own, or its field's label. */
  const readHeading = (column: DataTableColumn): string =>
    column.header ?? scope.names.readFieldLabel(column.field ?? column.id);

  /** The columns, refused where they are not the provider's own list. */
  const declared = $derived.by((): readonly DataTableColumn[] => {
    assertColumnsOver(columns, scope.provider.collection, "DataViewsCards");
    for (const column of columns) {
      if (column.field === undefined && !readContent(column.id)?.cell) {
        throw new Error(
          `DataViewsCards draws the column "${column.id}", which shows no field, and found no cell for it: give it one with the list's own Content`,
        );
      }
    }
    return columns;
  });
  const heading = $derived.by(() => {
    const found = declared.find((column) => column.id === title);
    if (found === undefined) {
      throw new Error(`DataViewsCards names no column "${title}" as its title`);
    }
    return found;
  });
  const details = $derived(declared.filter((column) => column !== heading));

  // The fields the cards observe, at one reference while they are the same.
  let heldFields: readonly string[] = [];
  const fields = $derived.by(() => {
    const next = declared.flatMap(({ field }) =>
      field === undefined ? [] : [field],
    );
    if (!areListsEqual(heldFields, next, Object.is)) heldFields = next;
    return heldFields;
  });
  const { store } = $derived(scope.provider);
  const scopes = $derived(
    createRowScopes<object>({
      result: store.result.state,
      selection: store.selection.state,
      fields,
    }),
  );
  // Publishes the rows and the selection into each card's channels while the
  // cards are mounted. Only another provider, or other fields, start it
  // again. The row scopes do not count their observers, so the cards observe
  // them, once.
  $effect(() => {
    const { observe } = scopes;
    return untrack(observe);
  });

  const result = $derived(readChannel(store.result.state));
  // The core's answer, at one reference while it says the same, so the
  // entries are listed again only when a card's identity or the status moves.
  let heldStatus: DisplayStatus | null = null;
  const status = $derived.by(() => {
    const next = resolveDisplayStatus(readChannel(store.query.state), result);
    if (!areDisplayStatusesEqual(heldStatus, next)) heldStatus = next;
    return heldStatus;
  });
  // The core decides which records stay in view under a status.
  const records = $derived(
    listDisplayEntries({ rowIds: readChannel(scopes.ids), status }).flatMap(
      (entry) => (entry.kind === "record" ? [entry] : []),
    ),
  );
  // Busy while a request is in flight, and only then.
  const busy = $derived(result.pendingRequestId !== null);
</script>

<!-- First, so that what each column draws is known before any card is drawn, by a server's one pass too. -->
{@render children?.()}<section {...rest} class={["ds data-cards", className]} aria-label={label} aria-busy={busy}>
  {#if selectable}<SelectAllOnPage ids={scopes.ids} {scope} />{/if}
  {#if status}<StatusItem {status} content={statusContent} describe={(shown) => describeStatus(shown, scope.messages, scope.names)} />{/if}
  <div class="grid intrinsic"><div class="ds cards subgrid" role="list" style:--card-span={CARD_SPAN}>{#each records as entry (entry.id)}<CardItem channels={scopes.readRow(entry.rowId)} title={heading} {details} {selectable} getRowLabel={getRowLabel as RowLabeller | undefined} {readHeading} {reach} />{/each}</div></div>
</section>

<!-- @component
The records of the page as cards, inside a root or over a provider of their
own: one card for each record, headed and named by its title column, with the
other columns listed beneath it. The cards are a list, and each card an item
of it, so a reader moves through them in order with no key of their own to
learn.

They draw records and nothing else: they do not fetch, sort or page. The sort
panel and the pagination stand beside them. They read what the table reads,
the rows, the core's status and the selection, so a record selected on a card
is selected in every table over the provider, and a column's
`<columns.Content>` draws on a card as it does in a cell.

With `selectable`, each card carries its checkbox, and one checkbox above the
cards selects or clears every card on the page, leaving a selection made
elsewhere alone. The core's status shows above the cards, as the table's
does: in place of them when nothing can be shown, and over them when they no
longer answer the query.

Every word they draw comes from the messages, over English; the fields and
the records are the application's own. Inside a root they take the root's
words, and over a provider of their own the `messages` and `labels` they are
given.

Without scripts the cards are plain list markup, drawn on the server with the
rows of the address's query, and their checkboxes are native, and disabled
until scripts run.

No entry of the package exports them: a story or a test imports them from
`src/lib/pattern/DataViewsCards`.

@throws With neither a provider nor a root; over a provider
`createDataViewsProvider` did not build; over columns that `createColumns`
did not make, or declared for another collection than its provider's; with a
`title` that names no column; and drawing a column that shows no field and
has no cell of its own.

@experimental A prototype that no entry of the package exports: its shape
may change, or it may be withdrawn.
-->
