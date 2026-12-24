<script lang="ts">
  import { QueryChip } from "../../lib/component/QueryChip/index.js";
  import { COLUMN } from "./constants.js";
  import RovingScope from "./RovingScope.svelte";
</script>

<div style={COLUMN}><QueryChip removeHref="?" removeLabel="Remove status is any of deployed, ready"><QueryChip.Segment>status</QueryChip.Segment><QueryChip.Segment condition="inclusion">is any of</QueryChip.Segment><QueryChip.Segment>deployed, ready</QueryChip.Segment></QueryChip><RovingScope activeItem="draft:entry"><QueryChip id="draft" unity="joined" label="status" onremove={() => {}} removeLabel="Remove status"><QueryChip.Segment onactivate={() => {}}>status</QueryChip.Segment><QueryChip.Entry value="" label="Value for status" /></QueryChip></RovingScope></div>

<!-- @component
A read-only chip with a remove link, and a draft chip that shares a tab stop:
the page a story of chips before scripts run is drawn from.
-->
