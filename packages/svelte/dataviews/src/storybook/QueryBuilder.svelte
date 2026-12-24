<script lang="ts" module>
  import {
    createArraySource,
    createCollection,
    createDataViewsProvider,
  } from "@canonical/dataviews-core";
  import { DataViews } from "../lib/pattern/DataViews/index.js";
  import { DataViewsQueryBar } from "../lib/pattern/DataViewsQueryBar/index.js";

  /** One record the builder's clauses filter. */
  type PoolMachine = {
    readonly id: string;
    readonly status: string;
    readonly pool: string;
    readonly owner: string;
  };

  /** Three closed fields, each with a handful of values. */
  const collection = createCollection({
    identify: (machine: PoolMachine) => machine.id,
    fields: [
      {
        field: "status",
        kind: "choices",
        options: ["deployed", "ready", "commissioning", "broken"],
      },
      {
        field: "pool",
        kind: "choices",
        options: ["default", "gpu", "storage"],
      },
      { field: "owner", kind: "choices", options: ["admin", "alice", "bob"] },
    ],
  });

  /** Six machines across the values. */
  const rows: readonly PoolMachine[] = [
    { id: "p1", status: "deployed", pool: "default", owner: "admin" },
    { id: "p2", status: "ready", pool: "gpu", owner: "alice" },
    { id: "p3", status: "commissioning", pool: "storage", owner: "bob" },
    { id: "p4", status: "broken", pool: "default", owner: "alice" },
    { id: "p5", status: "deployed", pool: "gpu", owner: "bob" },
    { id: "p6", status: "ready", pool: "storage", owner: "admin" },
  ];
</script>

<script lang="ts">
  const {
    initial,
    inlineSize,
  }: {
    /** The query the clauses start from, as canonical text. */
    initial?: string | undefined;
    /** The field's width, so a story can make chips overflow. */
    inlineSize?: string | undefined;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createDataViewsProvider({
    collection,
    source: createArraySource({ rows, collection }),
    ...(initial === undefined ? {} : { initialState: { query: initial } }),
  });
</script>

<DataViews {provider}><div style={inlineSize === undefined ? undefined : `inline-size: ${inlineSize}`}><DataViewsQueryBar label="Filter machines" /></div></DataViews>

<!-- @component
The query bar over three closed fields, as the query input's stories show the
input hosted: the bar owns every rule of building, editing and removing
chips, and this host only gives it a collection.
-->
