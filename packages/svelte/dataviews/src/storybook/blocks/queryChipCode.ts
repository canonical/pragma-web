import indent from "../indent.js";

/** The query chip's stories, as the query bar would draw them. */

/** One settled part: its text, and the condition an operator's carries. */
const spellSegment = (text: string, attributes = ""): string =>
  `<QueryChip.Segment${attributes}>${text}</QueryChip.Segment>`;

/** A chip of settled parts, each line of them inside its tags. */
const spellChip = (attributes: string, ...parts: readonly string[]): string =>
  `<QueryChip${attributes}>\n${indent(parts.join("\n"))}\n</QueryChip>`;

const CLAUSE = [
  spellSegment("status"),
  spellSegment("is any of", ' condition="inclusion"'),
  spellSegment("deployed, ready"),
];

/** What a chip whose parts can be changed adds to each of them. */
const ACTIVE = " onactivate={edit}";

const spellActiveClause = (id: string): readonly string[] => [
  spellSegment("status", ` data-control="${id}:field"${ACTIVE}`),
  spellSegment("is any of", ` condition="inclusion"${ACTIVE}`),
  spellSegment("deployed, ready", ACTIVE),
];

const REMOVE_LABEL = ' removeLabel="Remove status is any of deployed, ready"';

/** Where chips whose parts can be chosen stand. */
const TOOLBAR =
  "<!-- Inside the query input's toolbar, whose one tab stop the chips share. -->";

export const clauseCode = spellChip("", ...CLAUSE);

export const operatorsCode = [
  spellChip("", ...CLAUSE),
  spellChip(
    "",
    spellSegment("status"),
    spellSegment("is not", ' condition="exclusion"'),
    spellSegment("failed"),
  ),
  spellChip(
    "",
    spellSegment("hostname"),
    spellSegment("contains", ' condition="match"'),
    spellSegment("web"),
  ),
  spellChip(
    "",
    spellSegment("cpu"),
    spellSegment("between", ' condition="range"'),
    spellSegment("4 and 16"),
  ),
  spellChip(
    "",
    spellSegment("owner"),
    spellSegment("is set", ' condition="presence"'),
  ),
].join("\n");

export const draftCode = `<script lang="ts">
  let value = $state("");
</script>

${TOOLBAR}
${spellChip(
  ' id="draft" label="status"',
  spellSegment("status", ACTIVE),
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
${spellChip(
  ' id="formatted" label="created after"',
  spellSegment("created", ACTIVE),
  spellSegment("after", ` condition="range"${ACTIVE}`),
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
${spellChip(
  ' id="edited" label="status is any of {value}"',
  spellSegment("status", ` data-control="edited:field"${ACTIVE}`),
  spellSegment("is any of", ` condition="inclusion"${ACTIVE}`),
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
  spellChip(' unity="separated"', ...CLAUSE),
  spellChip(' unity="joined"', ...CLAUSE),
  "<!-- The flat form: `separated`, with its component tokens remapped. -->",
  spellChip(
    ' style="--query-chip-radius: 0; --query-chip-segment-background: transparent"',
    ...CLAUSE,
  ),
].join("\n");

export const statesCode = [
  TOOLBAR,
  '{#each ["separated", "joined"] as const as unity (unity)}',
  indent(
    [
      spellChip(
        ' id="{unity}-selected" {unity} label="status is any of deployed, ready"',
        ...spellActiveClause("{unity}-selected"),
      ),
      spellChip(
        ' id="{unity}-invalid" {unity} label="status is deploying"',
        spellSegment(
          "status",
          ` data-control="{unity}-invalid:field"${ACTIVE}`,
        ),
        spellSegment("is", ` condition="inclusion"${ACTIVE}`),
        spellSegment(
          "deploying",
          ` invalid description="Invalid: no such status"${ACTIVE}`,
        ),
      ),
      spellChip(
        ' id="{unity}-refused" {unity} severity="error" label="cpu is 4"',
        spellSegment(
          "cpu",
          ` data-control="{unity}-refused:field" description="Refused: the source cannot filter on cpu"${ACTIVE}`,
        ),
        spellSegment("is", ACTIVE),
        spellSegment("4", ACTIVE),
      ),
      spellChip(
        ' id="{unity}-disabled" {unity} disabled label="status is any of deployed, ready"',
        ...spellActiveClause("{unity}-disabled"),
      ),
    ].join("\n"),
  ),
  "{/each}",
].join("\n");

export const removableCode = [
  spellChip(` onremove={remove}${REMOVE_LABEL}`, ...CLAUSE),
  "<!-- With an address the control is a link, so it works before scripts run. -->",
  spellChip(` removeHref="?"${REMOVE_LABEL}`, ...CLAUSE),
].join("\n");

export const inRovingContextCode = `<script lang="ts">
  let value = $state("");
</script>

${TOOLBAR}
${spellChip(
  ` id="status" label="status is any of deployed, ready" onremove={remove}${REMOVE_LABEL}`,
  ...spellActiveClause("status"),
)}
${spellChip(
  ' id="draft" label="cpu"',
  spellSegment("cpu", ACTIVE),
  '<QueryChip.Entry bind:value label="Operator and value for cpu" />',
)}`;

export const rightToLeftCode = `<div dir="rtl">
${indent(
  spellChip(
    ' onremove={remove} removeLabel="إزالة"',
    spellSegment("الحالة"),
    spellSegment("هي", ' condition="inclusion"'),
    spellSegment("منشور"),
  ),
)}
</div>`;

export const withoutScriptsCode = `${spellChip(` removeHref="?"${REMOVE_LABEL}`, ...CLAUSE)}
<!-- With no address, the remove control waits for scripts. -->
${spellChip(
  ' id="draft" unity="joined" label="status" onremove={remove} removeLabel="Remove status"',
  spellSegment("status", ACTIVE),
  '<QueryChip.Entry value="" label="Value for status" />',
)}`;

/** The three clauses a list's stories hold: a status, a range and a search. */
const LISTED = [
  spellChip(` onremove={remove}${REMOVE_LABEL}`, ...CLAUSE),
  spellChip(
    ' onremove={remove} removeLabel="Remove cpu between 4 and 16"',
    spellSegment("cpu"),
    spellSegment("between", ' condition="range"'),
    spellSegment("4 and 16"),
  ),
  spellChip(
    ' onremove={remove} removeLabel="Remove search web"',
    spellSegment("web"),
  ),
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
    spellChip(
      ' onremove={remove} removeLabel="Remove description"',
      spellSegment("description"),
      spellSegment("contains", ' condition="match"'),
      spellSegment("a value far too long to fit on one line of this row"),
    ),
  ),
)}
</div>`;

export const namedByHeadingCode = `<h2 id="applied-filters">Applied filters</h2>
${spellChipsList('aria-labelledby="applied-filters"')}`;
