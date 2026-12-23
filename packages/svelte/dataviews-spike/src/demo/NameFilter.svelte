<script lang="ts">
  // A filter of the application's own, bound to its member of the scope.
  import { getDataViews } from "../lib/index.js";
  import { blocks } from "./collection.js";

  const dv = getDataViews(blocks);
</script>

<label
  >Name contains <input bind:value={dv.filters.name.contains.input} /></label
>
