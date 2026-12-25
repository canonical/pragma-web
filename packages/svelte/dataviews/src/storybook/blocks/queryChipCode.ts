/** The query chip's stories, as the query bar would draw them. */

const indent = (text: string): string => text.replaceAll(/^(?=.)/gm, "  ");

/** One settled part: its text, and the condition an operator's carries. */
const segment = (text: string, attributes = ""): string =>
  `<QueryChip.Segment${attributes}>${text}</QueryChip.Segment>`;

/** A chip of settled parts, each line of them inside its tags. */
const chip = (attributes: string, ...parts: readonly string[]): string =>
  `<QueryChip${attributes}>\n${indent(parts.join("\n"))}\n</QueryChip>`;

const CLAUSE = [
  segment("status"),
  segment("is any of", ' condition="inclusion"'),
  segment("deployed, ready"),
];

/** What a chip whose parts can be changed adds to each of them. */
const ACTIVE = " onactivate={edit}";

const activeClause = (id: string): readonly string[] => [
  segment("status", ` data-control="${id}:field"${ACTIVE}`),
  segment("is any of", ` condition="inclusion"${ACTIVE}`),
  segment("deployed, ready", ACTIVE),
];

const REMOVE_LABEL = ' removeLabel="Remove status is any of deployed, ready"';

/** Where chips whose parts can be chosen stand. */
const TOOLBAR =
  "<!-- Inside the query input's toolbar, whose one tab stop the chips share. -->";

export const clauseCode = chip("", ...CLAUSE);

export const operatorsCode = [
  chip("", ...CLAUSE),
  chip(
    "",
    segment("status"),
    segment("is not", ' condition="exclusion"'),
    segment("failed"),
  ),
  chip(
    "",
    segment("hostname"),
    segment("contains", ' condition="match"'),
    segment("web"),
  ),
  chip(
    "",
    segment("cpu"),
    segment("between", ' condition="range"'),
    segment("4 and 16"),
  ),
  chip("", segment("owner"), segment("is set", ' condition="presence"')),
].join("\n");

export const draftCode = `<script lang="ts">
  let value = $state("");
</script>

${TOOLBAR}
${chip(
  ' id="draft" label="status"',
  segment("status", ACTIVE),
  `<QueryChip.Entry
  bind:value
  label="Operator and value for status"
  placeholder="is, is not, contains…"
/>`,
)}`;

export const formattedCode = `<script lang="ts">
  let value = $state("2026-1");
</script>

${TOOLBAR}
${chip(
  ' id="formatted" label="created after"',
  segment("created", ACTIVE),
  segment("after", ` condition="range"${ACTIVE}`),
  `<QueryChip.Entry
  bind:value
  label="Date for created after"
  template="YYYY-MM-DD"
  formatDescription="Date, format YYYY-MM-DD"
  suffix="UTC"
/>`,
)}`;

export const editedCode = `<script lang="ts">
  let value = $state("deployed, ready");
  let isEditing = $state(false);
</script>

${TOOLBAR}
${chip(
  ' id="edited" label="status is any of {value}"',
  segment("status", ` data-control="edited:field"${ACTIVE}`),
  segment("is any of", ` condition="inclusion"${ACTIVE}`),
  `{#if isEditing}
  <QueryChip.Entry
    bind:value
    label="Value for status is any of"
    onkeydown={(event) => { if (event.key === "Enter") isEditing = false; }}
  />
{:else}
  <QueryChip.Segment onactivate={() => { isEditing = true; }}>{value}</QueryChip.Segment>
{/if}`,
)}`;

export const versionsCode = [
  chip(' unity="separated"', ...CLAUSE),
  chip(' unity="joined"', ...CLAUSE),
  "<!-- The flat form: `separated`, with its component tokens remapped. -->",
  chip(
    ' style="--query-chip-radius: 0; --query-chip-segment-background: transparent"',
    ...CLAUSE,
  ),
].join("\n");

export const statesCode = [
  TOOLBAR,
  '{#each ["separated", "joined"] as const as unity (unity)}',
  indent(
    [
      chip(
        ' id="{unity}-selected" {unity} label="status is any of deployed, ready"',
        ...activeClause("{unity}-selected"),
      ),
      chip(
        ' id="{unity}-invalid" {unity} label="status is deploying"',
        segment("status", ` data-control="{unity}-invalid:field"${ACTIVE}`),
        segment("is", ` condition="inclusion"${ACTIVE}`),
        segment(
          "deploying",
          ` invalid description="Invalid: no such status"${ACTIVE}`,
        ),
      ),
      chip(
        ' id="{unity}-refused" {unity} severity="error" label="cpu is 4"',
        segment(
          "cpu",
          ` data-control="{unity}-refused:field" description="Refused: the source cannot filter on cpu"${ACTIVE}`,
        ),
        segment("is", ACTIVE),
        segment("4", ACTIVE),
      ),
      chip(
        ' id="{unity}-disabled" {unity} disabled label="status is any of deployed, ready"',
        ...activeClause("{unity}-disabled"),
      ),
    ].join("\n"),
  ),
  "{/each}",
].join("\n");

export const removableCode = [
  chip(` onremove={remove}${REMOVE_LABEL}`, ...CLAUSE),
  "<!-- With an address the control is a link, so it works before scripts run. -->",
  chip(` removeHref="?"${REMOVE_LABEL}`, ...CLAUSE),
].join("\n");

export const inRovingContextCode = `<script lang="ts">
  let value = $state("");
</script>

${TOOLBAR}
${chip(
  ` id="status" label="status is any of deployed, ready" onremove={remove}${REMOVE_LABEL}`,
  ...activeClause("status"),
)}
${chip(
  ' id="draft" label="cpu"',
  segment("cpu", ACTIVE),
  '<QueryChip.Entry bind:value label="Operator and value for cpu" />',
)}`;

export const rightToLeftCode = `<div dir="rtl">
${indent(
  chip(
    ' onremove={remove} removeLabel="إزالة"',
    segment("الحالة"),
    segment("هي", ' condition="inclusion"'),
    segment("منشور"),
  ),
)}
</div>`;

export const withoutScriptsCode = `${chip(` removeHref="?"${REMOVE_LABEL}`, ...CLAUSE)}
<!-- With no address, the remove control waits for scripts. -->
${chip(
  ' id="draft" unity="joined" label="status" onremove={remove} removeLabel="Remove status"',
  segment("status", ACTIVE),
  '<QueryChip.Entry value="" label="Value for status" />',
)}`;

/** The three clauses a list's stories hold: a status, a range and a search. */
const LISTED = [
  chip(` onremove={remove}${REMOVE_LABEL}`, ...CLAUSE),
  chip(
    ' onremove={remove} removeLabel="Remove cpu between 4 and 16"',
    segment("cpu"),
    segment("between", ' condition="range"'),
    segment("4 and 16"),
  ),
  chip(' onremove={remove} removeLabel="Remove search web"', segment("web")),
];

/** The chips' list, named as given, with what follows its three clauses. */
export const spellChipsList = (
  name = 'label="Filters"',
  ...further: readonly string[]
): string =>
  `<QueryChips ${name}>\n${indent([...LISTED, ...further].join("\n"))}\n</QueryChips>`;

export const wrappingCode = `<div style="inline-size: 20rem">
${indent(
  spellChipsList(
    undefined,
    chip(
      ' onremove={remove} removeLabel="Remove description"',
      segment("description"),
      segment("contains", ' condition="match"'),
      segment("a value far too long to fit on one line of this row"),
    ),
  ),
)}
</div>`;

export const namedByHeadingCode = `<h2 id="applied-filters">Applied filters</h2>
${spellChipsList('aria-labelledby="applied-filters"')}`;
