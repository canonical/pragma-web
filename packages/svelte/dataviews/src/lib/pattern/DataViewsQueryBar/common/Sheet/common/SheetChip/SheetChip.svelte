<script lang="ts">
  import type { QueryBarClause } from "@canonical/dataviews-core/bindings";
  import { QueryChip } from "../../../../../../component/QueryChip/index.js";
  import getRoot from "../../../../../../scope/getRoot.js";

  const {
    clause,
    onremove,
  }: {
    clause: QueryBarClause;
    /** Called with the clause's id as its remove control is pressed. */
    onremove: (clauseId: string) => void;
  } = $props();

  const root = getRoot("DataViewsQueryBar");
  const { id, label, removeId, removeLabel, removeHref, refusal, parts } =
    $derived(clause);
</script>

<QueryChip data-control={removeId} {label} severity={refusal === null ? undefined : "error"} onremove={() => onremove(id)} {removeLabel} removeHref={root.scripted ? undefined : (removeHref ?? undefined)}>{#each parts as part (part.id)}<QueryChip.Segment data-part={part.part} condition={part.condition ?? undefined} label={part.spoken ?? undefined} description={refusal ?? undefined}>{part.shown}</QueryChip.Segment>{/each}</QueryChip>

<!-- @component
One applied clause in the sheet, read-only: its parts are plain text, so the
chip's one tab stop is its remove control, named by the clause, or, before
scripts run, a link to where removing it leads. It carries its remove
control's id, for focus to find it. A refused clause is in the error tone, its
reason describing the remove control.
-->
