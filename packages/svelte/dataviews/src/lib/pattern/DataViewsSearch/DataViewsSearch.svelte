<script lang="ts">
  import {
    hasDestinations,
    QUERY_KEYS,
  } from "@canonical/dataviews-core/bindings";
  import { Button } from "../../common/Button/index.js";
  import { HiddenQueryFields } from "../../common/HiddenQueryFields/index.js";
  import { readChannel } from "../../reactivity/index.js";
  import getRoot from "../../scope/getRoot.js";
  import type { DataViewsSearchProps } from "./types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSearch/styles.css";

  const {
    label,
    class: className,
    id,
    ...rest
  }: DataViewsSearchProps = $props();

  const generatedId = $props.id();
  const inputId = $derived(id ?? generatedId);
  const root = getRoot("DataViewsSearch");
  const readQuery = () => {
    const { capabilities, store } = root.provider;
    if (capabilities.search === null) {
      throw new Error(
        "DataViewsSearch requires a source that declares search; this provider's declares none",
      );
    }
    return store.query;
  };
  // Checked while the part initialises, so a source without search fails the
  // mount.
  readQuery();
  const query = $derived(readQuery());
  // The GET form needs an address to lead to; without one, scripts alone
  // search.
  const linked = $derived(hasDestinations(root.provider));
</script>

<search><form method={linked ? "get" : undefined} class={linked ? "ds data-views-search" : "ds data-views-search scripted"} onsubmit={(event) => event.preventDefault()}><label for={inputId} class="label">{label ?? root.messages.search}</label><input {...rest} id={inputId} class={["input", className]} type="search" name={linked ? QUERY_KEYS.search : undefined} bind:value={() => readChannel(query.state).slice.search ?? "", (text) => query.setSearch(text)} />{#if linked}<HiddenQueryFields provider={root.provider} /><Button type="submit" importance="secondary" class="submit">{root.messages.submitSearch}</Button>{/if}</form></search>

<!-- @component
The search component serves as the entry point to a search experience,
allowing users to quickly find and access content by specifying a word or
phrase rather than manually navigating through an interface. It is almost
always used in conjunction with other components that enrich the search
experience and display results. Search is well-suited for documentation
sites, dashboards, and marketing websites where users need to locate specific
items efficiently. Use this component when users would benefit from a faster
alternative to manually browsing and scrolling through content.

It applies each edit as it is typed, replacing the history entry, and is a
GET form before scripts run; where the navigation adapter spells no address,
the form waits for scripts. It throws outside a root, and where the root's
source declares no search. The rest of the props reach the input.

`import { DataViewsSearch } from "@canonical/dataviews-svelte";`

@throws Outside a root, or where the root's source declares no search.

@implements ds:global.subcomponent.search_input

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
