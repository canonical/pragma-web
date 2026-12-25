import { FIELDS } from "./constants.js";

/** The query input's stories, as the query bar would draw them. */

const indent = (text: string): string => text.replaceAll(/^(?=.)/gm, "  ");

/** The query bar, which hosts the input and gives it its chips. */
export const hosted = `<DataViews {provider}>
  <DataViewsQueryBar label="Filter machines" />
</DataViews>`;

/** The input as the bar hosts it, over a provider that starts on a query. */
export const spellHosted = (
  query?: string,
  spell: (bar: string) => string = (bar) => bar,
): string =>
  `${query === undefined ? "" : `<!-- The provider starts on ${query}. -->\n`}${spell(hosted)}`;

export const beforeAButton = (bar: string): string =>
  `${bar}\n<button type="button">Elsewhere</button>`;

export const inANarrowBox = (bar: string): string =>
  `<div style="inline-size: 38rem">
${indent(bar)}
</div>
<p>Content after the field, which the focused field overlays.</p>`;

export const atTheBottom = (bar: string): string =>
  `<div style="display: grid; align-content: end; min-block-size: calc(100dvh - 2 * var(--dimension-300))">
${indent(bar)}
</div>`;

export const onASurface = (bar: string): string =>
  `<div class="surface" style="padding: var(--dimension-300); background: var(--surface-color-background)">
${indent(bar)}
</div>`;

export const inADenseScope = (bar: string): string =>
  `<!-- The scope's own class sets the density: comfortable, or dense. -->
<div class="dense">
${indent(bar)}
</div>`;

/** The input alone: its host holds the text, and what is open and marked. */
const spellField = (attributes: string): string => `<script lang="ts">
  let value = $state("");
  let open = $state(false);
  let highlighted = $state<string>();
</script>

<QueryInput
  label="Filter machines"
  placeholder="Search or filter"
${indent(attributes)}
  bind:value
  {open}
  onfocus={() => { open = true; }}
  onblur={() => { open = false; }}
  {highlighted}
  onhighlightchange={(id) => { highlighted = id; }}
/>`;

export const suggestionsCode = spellField(`options={[
${FIELDS.map(
  (option) =>
    `  { ${Object.entries(option)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
      .join(", ")} },`,
).join("\n")}
]}`);

export const loadingCode = spellField(`loading
loadingLabel="Loading suggestions"`);

export const emptyCode = spellField(`emptyText="No matching fields"
footer="Separate multiple values with commas"`);

export const disabledCode = `<QueryInput
  label="Filter machines"
  value=""
  hiddenLabel={(count) => \`+\${count} more\`}
  onclear={clear}
  clearLabel="Clear filters and search"
  disabled
>
  <QueryChips label="Filters">
    <QueryChip
      id="clause-1"
      label="status is deployed"
      disabled
      onremove={remove}
      removeLabel="Remove status is deployed"
    >
      <QueryChip.Segment onactivate={edit}>status</QueryChip.Segment>
      <QueryChip.Segment condition="inclusion" onactivate={edit}>is</QueryChip.Segment>
      <QueryChip.Segment onactivate={edit}>deployed</QueryChip.Segment>
    </QueryChip>
  </QueryChips>
</QueryInput>`;

export const withoutScriptsCode = `<form method="get">
  <QueryInput
    label="Filter machines"
    placeholder="Search or filter"
    name="q"
    value=""
    clearHref="?"
    clearLabel="Clear filters and search"
  />
</form>`;

export const withoutAddressesCode = `<!-- With no \`name\` and no \`clearHref\`, both controls wait for scripts. -->
<QueryInput
  label="Filter machines"
  placeholder="Search or filter"
  value=""
  onclear={clear}
  clearLabel="Clear filters and search"
/>`;
