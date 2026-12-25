/** What single stories of the query bar show, as an application writes it. */

export const outsideChangeCode = `<!-- It takes no focus on a press, so an edit in the bar keeps it. -->
<button
  type="button"
  onpointerdown={(event) => event.preventDefault()}
  onmousedown={(event) => event.preventDefault()}
  onclick={() =>
    provider.store.query.setPredicate({
      field: "tags",
      operator: "isAny",
      operands: ["ex-ssd"],
    })}
>
  Show only machines tagged ex-ssd
</button>`;

export const refusedLinkCode = `
// The page was opened at ?status=melted&tags=ex-gpu, a link asking for a
// status the machines lack.`;

export const presetsCode = `
// Named values, by field; each resolves when it is chosen.
const presets: NonNullable<DataViewsQueryBarProps["presets"]> = {
  deployed: [
    {
      label: "Deployed this year",
      resolve: () => ({
        operator: "gte",
        operands: [\`\${new Date().getFullYear()}-01-01\`],
      }),
    },
  ],
  status: [
    {
      label: "Not deployed",
      resolve: () => ({ operator: "isNone", operands: ["deployed"] }),
    },
  ],
};`;

export const quickFiltersCode = `<DataViewsQueryBar
  quickFilters={[
    "status",
    { field: "tags", arrangement: "words" },
    "pool",
    "memory",
    "owner",
  ]}
/>`;

export const exclusionCode = `<DataViewsQueryBar
  quickFilters={[{ field: "status", arrangement: "button" }]}
/>`;

export const actionBarCode = `<DataViewsActionBar>
  <button type="button">Tag</button>
</DataViewsActionBar>`;

/** The bar over the instances, whose collection is its own. */
export const instancesCode = `// columns.ts
import { createCollection } from "@canonical/dataviews-core";
import { createColumns } from "@canonical/dataviews-svelte";
import type { Instance } from "./instances.js";

// The source reads a starting instance as Running, while its phase says
// Starting.
export const instanceCollection = createCollection({
  identify: (instance: Instance) => instance.id,
  fields: [
    { field: "status", kind: "choices", options: ["Running", "Stopped"] },
    { field: "name", kind: "text", label: "Instance" },
  ],
});

export const columns = createColumns({
  collection: instanceCollection,
  columns: [{ field: "name" }, { id: "phase", header: "Phase" }],
});

<!-- Instances.svelte -->
<script lang="ts">
  import {
    createArraySource,
    createDataViewsProvider,
  } from "@canonical/dataviews-core";
  import {
    DataViews,
    DataViewsQueryBar,
    DataViewsTable,
  } from "@canonical/dataviews-svelte";
  import { columns, instanceCollection } from "./columns.js";
  import { instances } from "./instances.js";

  // Built once, and kept out of $state: the parts observe it, which starts
  // its source and ports.
  const provider = createDataViewsProvider({
    collection: instanceCollection,
    source: createArraySource({
      rows: instances,
      collection: instanceCollection,
    }),
    initialState: { query: "status=Running" },
  });
</script>

<!-- An instance's phase, which no field of the collection carries. -->
<DataViews {provider}>
  <DataViewsQueryBar />
  <DataViewsTable {columns} label="Instances">
    <columns.Content column="phase">
      {#snippet cell({ record })}{record.phase}{/snippet}
    </columns.Content>
  </DataViewsTable>
</DataViews>`;
