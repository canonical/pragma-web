<script
  lang="ts"
  generics="TRow extends object, TValues extends object"
>
  import {
    createRowScopes,
    resolveColumnArrangement,
  } from "@canonical/dataviews-core/bindings";
  import { type Snippet, untrack } from "svelte";
  import { SvelteMap } from "svelte/reactivity";
  import type { DeclaredColumns } from "../types/api/columns.js";
  import { getScope, type Registry, setRegistry } from "./context.js";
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

  const scope = getScope();
  const arranged = $derived(
    table === undefined
      ? declared.map((column) => ({ column, hidden: false, width: null }))
      : resolveColumnArrangement(
          table,
          declared,
          readChannel(scope.store.preferences.state).presentation,
        ),
  );
  const columns = $derived(
    arranged.flatMap(({ column, hidden }) => (hidden ? [] : column)),
  );
  const contents = new SvelteMap<string, Parameters<Registry["register"]>[1]>();
  setRegistry({
    get columns() {
      return declared;
    },
    register(column, content) {
      contents.set(column, content);
      return () => {
        contents.delete(column);
      };
    },
  });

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
<table aria-label={label}>
  <colgroup>
    {#each arranged.filter(({ hidden }) => !hidden) as { column, width } (column.id)}
      <col style:width={width === null ? undefined : `${width}px`} />
    {/each}
  </colgroup>
  <thead>
    <tr>
      {#each columns as { id, header, field } (id)}
        {@const text = header ?? field ?? id}
        {@const content = contents.get(id)?.header}
        <th scope="col"
          >{#if content}{@render content({ columnId: id, text })}{:else}{text}{/if}</th
        >
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each readChannel(scopes.ids) as rowId (rowId)}
      {@const row = scopes.readRow(rowId)}
      <tr>
        {#each columns as { id, field } (id)}
          {@const content = contents.get(id)?.cell}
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
          <td>{#if content}{@render content(cell)}{:else}{cell.value}{/if}</td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
