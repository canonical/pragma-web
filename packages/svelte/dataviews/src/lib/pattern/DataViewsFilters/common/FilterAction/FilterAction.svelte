<script lang="ts">
  import { Button } from "../../../../common/Button/index.js";
  import getRoot from "../../../../scope/getRoot.js";
  import type { FilterActionData } from "../types.js";

  const {
    action,
    onchoose,
    class: className,
  }: {
    action: FilterActionData;
    /** Called with the action's id as its button is pressed. */
    onchoose: (id: string) => void;
    /** Which action it is, as the stylesheet knows it. */
    class: string;
  } = $props();

  const root = getRoot("DataViewsFilters");
</script>

{#if root.scripted}<Button type="button" importance="tertiary" class={className} data-control={action.id} onclick={() => onchoose(action.id)}>{action.label}</Button>{:else if action.href != null}<a class={className} data-control={action.id} href={action.href}>{action.label}</a>{/if}

<!-- @component
A control that is a link before scripts run and a button after. Both carry
the action's id, so the form hands the link's focus to its button. Where no
address can say it, nothing is drawn until scripts run.
-->
