<script lang="ts">
  import { getDataViews } from "../lib/index.js";
  import { blocks } from "./collection.js";

  const dv = getDataViews(blocks);
</script>

<output>{dv.selection.ids.size} selected</output>
