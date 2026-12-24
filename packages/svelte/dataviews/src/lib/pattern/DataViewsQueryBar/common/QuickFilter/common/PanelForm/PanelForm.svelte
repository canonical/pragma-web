<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "../../../../../../common/Button/index.js";
  import { HiddenFields } from "../../../../../../common/HiddenFields/index.js";
  import getRoot from "../../../../../../scope/getRoot.js";
  import type { PanelFilter } from "../../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/PanelForm/styles.css";

  const {
    hidden,
    linked,
    children,
  }: {
    /** What the form carries beside its own controls. */
    hidden: PanelFilter["hidden"];
    /** Whether an address can say a filter, as a GET form needs. */
    linked: boolean;
    /** The panel's controls. */
    children: Snippet;
  } = $props();

  const root = getRoot("DataViewsQueryBar");
</script>

{#if linked}<form method="get" class="ds data-views-quick-filter-form" onsubmit={(event) => event.preventDefault()}>{@render children()}{#if !root.scripted}<HiddenFields fields={hidden} /><Button type="submit" importance="secondary" class="apply">{root.messages.submitQuickFilter}</Button>{/if}</form>{:else}{@render children()}{/if}

<!-- @component
A quick filter's panel as a GET form, where an address can say a filter: its
controls submit the clauses they stand for, and every other parameter rides in
hidden fields. Before scripts run, its submit button sends it; once they run,
the button and the hidden fields go, and each control commits as it changes.
Without an address, the controls stand alone.
-->
