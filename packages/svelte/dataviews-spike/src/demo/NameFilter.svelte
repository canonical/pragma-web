<script lang="ts">
  // A custom filter control, with no `bindDataViewsFilter`: the handle is a
  // member of the scope, and a function binding routes writes through `edit`.
  import { getDataViews, useDataViewsValue } from "../lib/index.js";
  import { blocks } from "./collection.js";

  const scope = getDataViews(blocks);
  const handle = $derived(scope.filters.name.contains);
  const state = useDataViewsValue(() => handle.state);
</script>

<label
  >Name contains <input
    bind:value={() => state.current.input, (text) => handle.edit(text)}
  /></label
>
