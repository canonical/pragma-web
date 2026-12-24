<script lang="ts">
  import type { AnyDataViewsProvider } from "@canonical/dataviews-core";
  import {
    listHiddenFields,
    QUERY_KEYS,
    watchDestinations,
  } from "@canonical/dataviews-core/bindings";
  import { readChannel } from "../../reactivity/index.js";
  import { HiddenFields } from "../HiddenFields/index.js";

  const {
    provider,
  }: {
    /** The provider whose query the form's submission keeps. */
    provider: AnyDataViewsProvider;
  } = $props();

  /** What the form's own input submits. */
  const OWN_KEYS = [QUERY_KEYS.search];

  const destinations = $derived(watchDestinations(provider));
  // The destination a submission reaches: the applied query less the search
  // the input submits itself, from the first page, as a search command would
  // leave it. Read again when the query, the open view or the address's other
  // parameters move.
  const fields = $derived.by(() => {
    readChannel(destinations);
    const { query } = provider.store;
    const { slice, window } = readChannel(query.state);
    const href = query.spellHref({
      slice: { ...slice, search: null },
      window: { ...window, page: 1, cursor: null },
    });
    return listHiddenFields(href, OWN_KEYS);
  });
</script>

<HiddenFields {fields} />

<!-- @component
The hidden controls of a GET search form: every parameter of the address a
submission reaches, less the search, which the form's own input submits.

@implements ds:apps.subcomponent.data_views-hidden_query_fields
-->
