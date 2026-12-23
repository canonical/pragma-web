<script lang="ts">
  // The machines over a source of one's own, whose first page a server sent.
  // Nobody asks for it: the provider reads what the source holds.
  import {
    createDataViewsProvider,
    createWindowNavigation,
    type Source,
  } from "@canonical/dataviews-core";
  import {
    DataViews,
    DataViewsPagination,
    DataViewsQueryBar,
    DataViewsSortPanel,
    DataViewsTable,
  } from "@canonical/dataviews-svelte";
  import { columns } from "./columns.js";
  import { type Machine, machines } from "./machines.js";
  import { createMachinesSource } from "./source.js";

  let { sent }: { sent: ReturnType<Source<Machine>["readDelivery"]> } =
    $props();

  const provider = createDataViewsProvider({
    collection: machines,
    source: createMachinesSource(({ refresh }) => (refresh ? null : sent)),
    navigation: createWindowNavigation(),
  });
</script>

<DataViews {provider}>
  <DataViewsQueryBar
    quickFilters={["status", { field: "name", arrangement: "button" }]}
    presets={{
      status: [
        {
          label: "At fault",
          resolve: () => ({ operator: "isAny", operands: ["failed"] }),
        },
      ],
    }}
  />
  <DataViewsSortPanel />
  <DataViewsTable {columns} label="Machines" />
  <DataViewsPagination />
</DataViews>
