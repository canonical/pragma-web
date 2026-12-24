<script lang="ts">
  import { QueryChip } from "../../lib/component/QueryChip/index.js";

  let value = $state("2026-1");
</script>

<QueryChip id="formatted" label="created after"><QueryChip.Segment onactivate={() => {}}>created</QueryChip.Segment><QueryChip.Segment condition="range" onactivate={() => {}}>after</QueryChip.Segment><QueryChip.Entry bind:value label="Date for created after" template="YYYY-MM-DD" formatDescription="Date, format YYYY-MM-DD" suffix="UTC" /></QueryChip>

<!-- @component
A chip whose entry shows a format template behind what is typed, and a suffix.
-->
