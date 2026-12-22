<script lang="ts">
  // What an application writes for a part of its own: the two public helpers.
  import { getDataViews, useDataViewsValue } from "../lib/index.js";
  import { blocks } from "./collection.js";

  const scope = getDataViews(blocks);
  const count = useDataViewsValue(() => scope.provider.selection.state, {
    select: ({ ids }) => ids.size,
  });
</script>

<output>{count.current} selected</output>
