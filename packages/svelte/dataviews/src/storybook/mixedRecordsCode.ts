/** The mixed-records story, as an application would write it. */
const mixedRecordsCode = `// columns.ts
import { createCollection } from "@canonical/dataviews-core";
import { createColumns } from "@canonical/dataviews-svelte";
import type { Workload } from "./workloads.js";

export const workloadCollection = createCollection({
  identify: (workload: Workload) => workload.id,
  fields: [
    { field: "name", kind: "text", label: "Name" },
    { field: "type", kind: "choices", label: "Type", options: ["container", "vm"] },
    { field: "image", kind: "text", label: "Image", appliesTo: ["container"] },
    { field: "cores", kind: "number", label: "Cores", min: 1, appliesTo: ["vm"] },
    { field: "host.region", kind: "text", label: "Region" },
  ],
  discriminator: "type",
});

export const columns = createColumns({
  collection: workloadCollection,
  columns: [
    { field: "name" },
    { field: "type" },
    { field: "image" },
    { field: "cores" },
    { field: "host.region" },
    { id: "runs", header: "Runs" },
  ],
});

<!-- Instances.svelte -->
<script lang="ts">
  import {
    createArraySource,
    createDataViewsProvider,
  } from "@canonical/dataviews-core";
  import { DataViewsTable } from "@canonical/dataviews-svelte";
  import { columns, workloadCollection } from "./columns.js";
  import { workloads } from "./workloads.js";

  const provider = createDataViewsProvider({
    collection: workloadCollection,
    source: createArraySource({
      rows: workloads,
      collection: workloadCollection,
    }),
  });
</script>

<DataViewsTable
  {provider}
  {columns}
  label="Instances"
  selectable
  getRowLabel={(workload) => \`\${workload.name} (\${workload.type})\`}
>
  <columns.Content column="runs">
    {#snippet cell({ record })}
      {record.type === "container"
        ? \`from \${record.image}\`
        : \`on \${record.cores} cores\`}
    {/snippet}
  </columns.Content>
</DataViewsTable>`;

export default mixedRecordsCode;
