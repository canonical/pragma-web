<script lang="ts">
  import { FilterOptions } from "../../lib/component/FilterOptions/index.js";
  import { TAGS } from "./constants.js";

  let tags = $state.raw<readonly string[]>(["ex-gpu"]);
</script>

<FilterOptions label="Tags" multiple options={TAGS.map((tag) => ({ value: tag, label: tag, current: tags.includes(tag), onselect: () => { tags = tags.includes(tag) ? tags.filter((held) => held !== tag) : [...tags, tag]; } }))} />

<!-- @component
Several tags at once, as checkboxes behave.
-->
