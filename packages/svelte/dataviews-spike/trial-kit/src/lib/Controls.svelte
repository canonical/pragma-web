<script lang="ts">
  import { page } from "$app/state";
  import getDataViews from "../../../src/trial/getDataViews.js";
  import { machines } from "../../../src/types/api/examples/machines.js";

  const dv = getDataViews(machines);
</script>

<input id="search" bind:value={dv.filters.name.contains.input} />
<button
  id="sort"
  type="button"
  onclick={() =>
    dv.store.query.setSort([{ field: "name", direction: "desc" }])}
  >Sort</button
>
<button
  id="failed"
  type="button"
  onclick={() => (dv.filters.status.isAny.choices = ["failed"])}>Failed</button
>
<button id="refresh" type="button" onclick={() => dv.refresh()}>Refresh</button>
<button
  id="next"
  type="button"
  onclick={() =>
    dv.store.query.navigateWindow({
      ...dv.query.window,
      page: dv.query.window.page + 1,
    })}>Next</button
>
<a id="link" href="?sort=name__desc&page=2&size=5">Page 2 as a link</a>
<form id="form" action={page.url.pathname}>
  <input name="name__contains" value="node-1" />
  <input type="hidden" name="size" value="5" />
  <button id="submit">Search</button>
</form>
<p id="pending">{dv.pending}</p>
<p id="page">{dv.query.window.page}</p>
