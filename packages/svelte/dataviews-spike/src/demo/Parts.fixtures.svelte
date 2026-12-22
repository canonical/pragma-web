<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import { DataViews } from "../lib/index.js";
  import type { Block, blocks } from "./collection.js";
  import NameFilter from "./NameFilter.svelte";
  import SelectedCount from "./SelectedCount.svelte";

  type Fields = (typeof blocks)["schema"]["fields"];
  let { provider }: { provider: DataViewsProvider<Fields, Block> } = $props();
</script>

<DataViews {provider}>
  <NameFilter />
  <SelectedCount />
</DataViews>
