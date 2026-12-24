<script lang="ts">
  import { rovingContext } from "../../lib/common/Roving/index.js";
  import { QueryChip } from "../../lib/component/QueryChip/index.js";
  import { ROW } from "./constants.js";

  let value = $state("deployed, ready");
  let activeItem = $state<string>();
  let toolbarRef = $state<HTMLDivElement>();
  // The host edits a part by moving the stop, and focus, onto the entry it
  // swaps in.
  const isEditing = $derived(activeItem === "edited:entry");
  const [, setRoving] = rovingContext;
  setRoving({
    get activeItem() {
      return activeItem ?? "edited:field";
    },
  });

  // Moves focus onto the control that takes the stop, each time the host
  // moves the stop and once the control is drawn.
  $effect(() => {
    if (activeItem === undefined) return;
    toolbarRef
      ?.querySelector<HTMLElement>(`[data-control="${activeItem}"]`)
      ?.focus();
  });
</script>

<div bind:this={toolbarRef} role="toolbar" aria-label="Query" style={ROW}><QueryChip id="edited" label="status is any of {value}"><QueryChip.Segment data-control="edited:field" onactivate={() => {}}>status</QueryChip.Segment><QueryChip.Segment condition="inclusion" onactivate={() => {}}>is any of</QueryChip.Segment>{#if isEditing}<QueryChip.Entry bind:value label="Value for status is any of" onkeydown={(event) => { if (event.key === "Enter") activeItem = "edited:field"; }} />{:else}<QueryChip.Segment onactivate={() => { activeItem = "edited:entry"; }}>{value}</QueryChip.Segment>{/if}</QueryChip></div>

<!-- @component
An edited chip: activating its value swaps that segment for an entry, which
takes focus, and Enter swaps it back.
-->
