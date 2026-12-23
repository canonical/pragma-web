<script lang="ts">
  import {
    hasDestinations,
    listHiddenFields,
    QUERY_KEYS,
  } from "@canonical/dataviews-core/bindings";
  import HiddenFields from "../common/HiddenFields.svelte";
  import { getRoot } from "../DataViews/context.js";
  import spellWithoutSearch from "../DataViewsQueryBar/spellWithoutSearch.js";
  import readChannel from "../reactivity/readChannel.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";

  let { label }: { label?: string | undefined } = $props();

  const uid = $props.id();
  const root = getRoot();
  const query = $derived.by(() => {
    if (root.provider.capabilities.search === null) {
      throw new Error(
        "DataViewsSearch requires a source that declares search; this provider's declares none",
      );
    }
    return root.provider.store.query;
  });
  const linked = $derived(hasDestinations(root.provider));
  const href = useSpelled(root, () => spellWithoutSearch(query));
</script>

<search>
  <form
    method={linked ? "get" : undefined}
    class={["ds data-views-search", { scripted: !linked }]}
    onsubmit={(event) => event.preventDefault()}
  >
    <label for={uid} class="label">{label ?? root.messages.search}</label>
    <input
      id={uid}
      class="input"
      type="search"
      name={linked ? QUERY_KEYS.search : undefined}
      bind:value={
        () => readChannel(query.state).slice.search ?? "",
        (text) => query.setSearch(text)
      }
    />
    {#if linked}
      <HiddenFields fields={listHiddenFields(href.current, [QUERY_KEYS.search])} />
      <button type="submit" class="ds button submit"
        >{root.messages.submitSearch}</button
      >
    {/if}
  </form>
</search>
