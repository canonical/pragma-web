<script
  lang="ts"
  generics="TRow extends object, TValues extends object"
>
  import {
    buildColumnTemplate,
    type ColumnSizing,
    createRowScopes,
    resolveColumnArrangement,
  } from "@canonical/dataviews-core/bindings";
  import { type Snippet, untrack } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import type { DeclaredColumns } from "../types/api/columns.js";
  import { columnRegistry } from "./columnRegistry.js";
  import { type ColumnEntry, getScope, setRegistry } from "./context.js";
  import readChannel from "./readChannel.js";

  let {
    columns: declared,
    id: table,
    label,
    children,
  }: {
    columns: DeclaredColumns<TRow, TValues>;
    /** Keeps the viewer's arrangement, under `table.<id>.*`. */
    id?: string;
    label: string;
    children?: Snippet;
  } = $props();

  const FLEXIBLE: ColumnSizing = { kind: "flex", weight: 1, minPx: 96 };
  const scope = getScope();
  $effect.pre(() => assertCollection());
  // svelte-ignore state_referenced_locally
  assertCollection();
  function assertCollection(): void {
    const over = columnRegistry.get(declared);
    if (over !== undefined && over !== scope.collection) {
      throw new Error(
        "DataViewsTable was given columns declared over another collection",
      );
    }
  }

  const arranged = $derived(
    table === undefined
      ? declared.map((column) => ({ column, hidden: false, width: null }))
      : resolveColumnArrangement(
          table,
          declared,
          readChannel(scope.store.preferences.state).presentation,
        ),
  );
  const shown = $derived(arranged.filter(({ hidden }) => !hidden));
  const columns = $derived(shown.map(({ column }) => column));
  // The one geometry publication, on the table: its rows are grids on it.
  const template = $derived(
    buildColumnTemplate(
      shown.map(({ column: { id, sizing }, width }) => ({
        id,
        sizing:
          width === null ? (sizing ?? FLEXIBLE) : { kind: "fixed", px: width },
      })),
      null,
    ),
  );

  // A set, for `delete` as a component goes: a `$state` read there still gives
  // the value from before the change, so a filtered copy would drop the entry
  // that replaced it.
  const entries = new SvelteSet<ColumnEntry>();
  setRegistry({
    get columns() {
      return declared;
    },
    register(entry) {
      entries.add(entry);
      // Itself only: Svelte starts a new branch before it ends the old one.
      return () => {
        entries.delete(entry);
      };
    },
  });
  /** What a column draws: of two entries, the one that started last. */
  const readContent = (id: string): ColumnEntry | undefined =>
    [...entries].findLast(({ column }) => column === id);
  /** The heading's own content, for a column that has something to draw. */
  const readHeader = (id: string, field: string | undefined) => {
    const content = readContent(id);
    if (field === undefined && content?.cell === undefined) {
      throw new Error(
        `The column "${id}" shows no field, so it needs content with a cell`,
      );
    }
    return content?.header;
  };

  const scopes = $derived(
    createRowScopes({
      answer: scope.store.answer.state,
      visit: scope.store.visit.state,
      fields: declared.flatMap(({ field }) => field ?? []),
    }),
  );
  // Publishes the rows into their channels while mounted; only another
  // provider or another list of columns starts it again.
  $effect(() => {
    const { observe } = scopes;
    return untrack(observe);
  });
</script>

<!-- First: what each column draws is known before the header is drawn. -->
{@render children?.()}
<div class="ds data-table">
  <table class="table dense" aria-label={label} style:--data-table-columns={template}>
    <thead class="header">
      <tr class="row">
        {#each columns as { id, header, field } (id)}
          {@const text = header ?? field ?? id}
          {@const content = readHeader(id, field)}
          <th class="ds data-table-header-cell" scope="col"
            ><span class="label"
              >{#if content}{@render content({ columnId: id, text })}{:else}{text}{/if}</span
            ></th
          >
        {/each}
      </tr>
    </thead>
    <tbody class="ds data-table-body">
      {#each readChannel(scopes.ids) as rowId (rowId)}
        {@const row = scopes.readRow(rowId)}
        <tr class="ds data-table-row">
          {#each columns as { id, field, rowHeader } (id)}
            {@const content = readContent(id)?.cell}
            {@const cell = {
              get value() {
                const channel = field && row.fields[field];
                return channel ? readChannel(channel) : undefined;
              },
              get record() {
                return readChannel(row.record);
              },
              get selected() {
                return readChannel(row.selected);
              },
              applicability: "applies",
              rowId,
              columnId: id,
            }}
            <svelte:element
              this={rowHeader ? "th" : "td"}
              class={["ds data-table-body-cell", { "row-header": rowHeader }]}
              scope={rowHeader ? "row" : undefined}
              >{#if content}{@render content(cell)}{:else}{cell.value}{/if}</svelte:element
            >
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
