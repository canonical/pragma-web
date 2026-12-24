<script lang="ts">
  import type {
    QueryBar,
    QueryBarClause,
  } from "@canonical/dataviews-core/bindings";
  import { QueryChip } from "../../../../component/QueryChip/index.js";
  import getRoot from "../../../../scope/getRoot.js";

  const {
    clause,
    bar,
  }: {
    /** The clause, which keeps its identity while it says the same. */
    clause: QueryBarClause;
    bar: Pick<QueryBar, "edit" | "type" | "remove">;
  } = $props();

  const root = getRoot("DataViewsQueryBar");
  const { id, label, removeLabel, removeHref, refusal, entry, parts } =
    $derived(clause);
  // What the chip shows, in order: a segment for each part, and the entry
  // where one is typed in. The entry is keyed by its name, so each part's
  // entry is a new focus, which screen readers announce.
  const slots = $derived.by(() => {
    const segments = parts.map((part) => ({ key: part.id, part }));
    if (entry === null) return segments;
    return [
      ...segments.slice(0, entry.position),
      { key: `entry:${entry.label}`, part: null },
      ...segments.slice(entry.position),
    ];
  });
  // The format an entry shows behind its text, and speaks.
  const format = $derived(
    entry === null || entry.format === null || entry.template === null
      ? { formatDescription: entry?.format ?? undefined }
      : { formatDescription: entry.format, template: entry.template },
  );
  const fault = $derived(
    entry === null || entry.fault === null
      ? {}
      : { invalid: true as const, description: entry.fault },
  );
</script>

<QueryChip {id} {label} severity={refusal === null ? undefined : "error"} onremove={() => bar.remove(id)} {removeLabel} removeHref={root.scripted ? undefined : (removeHref ?? undefined)}>{#each slots as { key, part } (key)}{#if part !== null}{#if refusal === null}<QueryChip.Segment data-control={part.id} condition={part.condition ?? undefined} label={part.spoken ?? undefined} onactivate={() => bar.edit(part.id)}>{part.shown}</QueryChip.Segment>{:else}<QueryChip.Segment data-control={part.id} condition={part.condition ?? undefined} label={part.spoken ?? undefined} description={refusal}>{part.shown}</QueryChip.Segment>{/if}{:else if entry !== null}<QueryChip.Entry label={entry.label} bind:value={() => entry.value, (text) => bar.type(entry.id, text)} {...format} {...fault} suffix={entry.suffix ?? undefined} />{/if}{/each}</QueryChip>

<!-- @component
One clause of the query as a chip, applied, refused, being built or being
edited: a segment for each part it shows, each editing its part, and an entry
where one is typed in. A refused clause is read-only, in the error tone, with
the reason as its description. Before scripts run, its remove control is a
link to the query without it.
-->
