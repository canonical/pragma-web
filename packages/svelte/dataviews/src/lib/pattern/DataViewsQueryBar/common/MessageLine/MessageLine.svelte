<script lang="ts">
  import type {
    QueryBar,
    QueryBarState,
  } from "@canonical/dataviews-core/bindings";
  import { Button } from "../../../../common/Button/index.js";
  import getRoot from "../../../../scope/getRoot.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/MessageLine/styles.css";

  const {
    notices,
    bar,
  }: {
    /** The messages, in order; the line draws nothing without one. */
    notices: QueryBarState["notices"];
    bar: Pick<QueryBar, "merge">;
  } = $props();

  const root = getRoot("DataViewsQueryBar");
</script>

{#if notices.length > 0}<div class="ds data-views-query-bar-message-line messages">{#each notices as { id, severity, text, mergeLabel, mergeHref } (id)}<p class="message" data-severity={severity}><span class="text">{text}</span>{#if mergeLabel !== null && root.scripted}<!-- A press takes no focus, so the field keeps its layout, wrapped or not, and the action stays under the pointer. --><Button type="button" importance="tertiary" class="action" onmousedown={(event) => event.preventDefault()} onclick={() => bar.merge(id)}>{mergeLabel}</Button>{:else if mergeLabel !== null && mergeHref !== null}<a class="action" href={mergeHref}>{mergeLabel}</a>{/if}</p>{/each}</div>{/if}

<!-- @component
The query bar's errors and warnings, visible while the field has focus: an
error's look without an alert's role, since the bar's announcer says each one
once, politely. A message may carry the one action that resolves it: a link to
the merged query before scripts run, a button after.
-->
