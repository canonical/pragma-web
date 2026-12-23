<script lang="ts">
  import type { DataViewsProvider } from "@canonical/dataviews-core";
  import { DataViews, DataViewsFilters } from "../lib/index.js";
  import type { Block, blocks } from "./collection.js";

  type Fields = (typeof blocks)["schema"]["fields"];
  let {
    provider,
    primary,
  }: {
    provider: DataViewsProvider<Fields, Block>;
    primary?: readonly string[];
  } = $props();
</script>

<DataViews {provider}><DataViewsFilters {primary} /></DataViews>
