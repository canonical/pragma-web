<script lang="ts">
  import type { QuickFilter } from "@canonical/dataviews-core/bindings";
  import { FilterButton } from "../../../../component/FilterButton/index.js";
  import { FilterOptions } from "../../../../component/FilterOptions/index.js";
  import getRoot from "../../../../scope/getRoot.js";
  import { BoundsPanel } from "./common/BoundsPanel/index.js";
  import { ChoicesPanel } from "./common/ChoicesPanel/index.js";
  import { PanelForm } from "./common/PanelForm/index.js";
  import { PresencePanel } from "./common/PresencePanel/index.js";
  import { TextPanel } from "./common/TextPanel/index.js";
  import type { QuickFilterCommands } from "./types.js";

  const {
    filter,
    filters,
    linked,
  }: {
    /** The filter, which keeps its identity while it says the same. */
    filter: QuickFilter;
    filters: QuickFilterCommands;
    /** Whether an address can say a filter, as the panel's GET form needs. */
    linked: boolean;
  } = $props();

  const wordsId = $props.id();
  const root = getRoot("DataViewsQueryBar");
  const condition = $derived(filter.condition ?? undefined);
  // A count above none is said in words: the two go together.
  const applied = $derived(
    filter.appliedLabel === null
      ? {}
      : { applied: filter.applied, appliedLabel: filter.appliedLabel },
  );
</script>

{#if filter.arrangement === "words"}<FilterOptions id={wordsId} label={filter.label} multiple={filter.multiple} {condition} appliedLabel={filter.appliedLabel ?? undefined} options={filter.words.map(({ id, label, current, excludedLabel, href }) => ({ value: id, label, current, excludedLabel: excludedLabel ?? undefined, href: root.scripted ? undefined : (href ?? undefined), onselect: () => filters.choose(id) }))} />{:else}<FilterButton label={filter.label} {condition} {...applied} panelControl={filter.panelId}><div class="body"><PanelForm hidden={filter.hidden} {linked}>{#if filter.kind === "choices"}<ChoicesPanel {filter} {filters} />{:else if filter.kind === "presence"}<PresencePanel {filter} {filters} />{:else if filter.kind === "text"}<TextPanel {filter} {filters} />{:else}<BoundsPanel {filter} {filters} />{/if}</PanelForm></div></FilterButton>{/if}

<!-- @component
One field's quick filter, beside the bar's field: its values as words, or a
filter button opening a panel of the controls its kind edits through. While
something applies, its name says so with its condition's mark. Each choice
commits at once. Before scripts run, where an address can say a filter, each
word is a link to the query with its condition set or removed, and the panel
is a GET form.
-->
