<script lang="ts">
  import type { FiltersControl } from "@canonical/dataviews-core/bindings";
  import { BoundFilter } from "../BoundFilter/index.js";
  import { ChoicesFilter } from "../ChoicesFilter/index.js";
  import { FurtherConjuncts } from "../FurtherConjuncts/index.js";
  import { PresenceFilter } from "../PresenceFilter/index.js";
  import { TextFilter } from "../TextFilter/index.js";
  import type { FilterCommands } from "../types.js";

  const {
    control,
    filters,
  }: {
    control: FiltersControl;
    filters: FilterCommands;
  } = $props();
</script>

{#if control.kind === "choices"}<ChoicesFilter {control} {filters} />{:else if control.kind === "presence"}<PresenceFilter {control} {filters} />{:else if control.kind === "text"}<TextFilter {control} {filters} />{:else}<BoundFilter {control} {filters} />{/if}{#if control.further.length > 0}<FurtherConjuncts conjuncts={control.further} {filters} />{/if}

<!-- @component
One control of the filters, by its field's kind, then the conjuncts at its
address that it does not edit.
-->
