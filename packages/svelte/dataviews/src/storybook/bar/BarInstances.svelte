<script lang="ts" module>
  import {
    createArraySource,
    createCollection,
    createDataViewsProvider,
  } from "@canonical/dataviews-core";
  import { createColumns } from "../../lib/columns/index.js";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { DataViewsQueryBar } from "../../lib/pattern/DataViewsQueryBar/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import type { BarStoryArgs } from "./types.js";

  /** An instance: its status, and the phase it is in. */
  type Instance = {
    readonly id: string;
    readonly name: string;
    readonly status: "Running" | "Stopped";
    readonly phase: string;
  };

  /**
   * The instances' collection: the source reads a starting instance as
   * Running, while its phase says Starting.
   */
  const instanceCollection = createCollection({
    identify: (instance: Instance) => instance.id,
    fields: [
      { field: "status", kind: "choices", options: ["Running", "Stopped"] },
      { field: "name", kind: "text", label: "Instance" },
    ],
  });

  const instances: readonly Instance[] = [
    { id: "i1", name: "ex-web-1", status: "Running", phase: "Running" },
    { id: "i2", name: "ex-web-2", status: "Running", phase: "Starting" },
    { id: "i3", name: "ex-db-1", status: "Stopped", phase: "Stopped" },
    { id: "i4", name: "ex-db-2", status: "Running", phase: "Starting" },
  ];

  const columns = createColumns({
    collection: instanceCollection,
    columns: [{ field: "name" }, { id: "phase", header: "Phase" }],
  });
</script>

<script lang="ts">
  const { messages, ...bar }: BarStoryArgs = $props();

  // Built once, as an application builds its own.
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
<DataViews {provider} {messages}><DataViewsQueryBar {...bar} /><DataViewsTable {columns} label="Instances"><columns.Content column="phase">{#snippet cell({ record })}{record.phase}{/snippet}</columns.Content></DataViewsTable></DataViews>

<!-- @component
The query bar over four instances, filtered by status, with the phase each is
in drawn beside it.
-->
