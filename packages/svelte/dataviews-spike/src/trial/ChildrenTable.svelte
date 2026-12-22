<script lang="ts">
  import type { Snippet } from "svelte";
  import { SvelteMap } from "svelte/reactivity";
  import { getScope } from "./context.js";
  import { type Declared, setDeclared } from "./declared.js";

  let { label, children }: { label: string; children: Snippet } = $props();
  const scope = getScope();
  // In the order the children registered, which is the only order known.
  const columns = new SvelteMap<string, Declared>();
  setDeclared({
    register(id, column) {
      columns.set(id, column);
      return () => {
        columns.delete(id);
      };
    },
  });
</script>

{@render children()}
<table aria-label={label}>
  <thead>
    <tr>
      {#each columns as [id, { header, field }] (id)}
        <th scope="col"
          >{#if typeof header === "function"}{@render header()}{:else}{header ??
              field}{/if}</th
        >
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each scope.rows.entries as { id: rowId, record } (rowId)}
      <tr>
        {#each columns as [id, { cell, field }] (id)}
          {@const value = (record as Record<string, unknown>)[field]}
          <td
            >{#if cell}{@render cell({ value, record })}{:else}{value}{/if}</td
          >
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
