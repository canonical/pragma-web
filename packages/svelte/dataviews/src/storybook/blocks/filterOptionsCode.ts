/** The filter options' stories, as the query bar would draw them. */

const statusState = (initial: string | null): string =>
  `  const statuses = [
    { value: "deployed", count: "12" },
    { value: "ready", count: "4" },
    { value: "broken", count: "1" },
  ];
  let status = $state<string | null>(${JSON.stringify(initial)});`;

const statusWords = `<FilterOptions
  label="Status"
  options={[
    { value: "", label: "All", current: status === null, onselect: () => { status = null; } },
    ...statuses.map(({ value, count }) => ({
      value,
      label: value,
      count,
      current: status === value,
      onselect: () => { status = value; },
    })),
  ]}
/>`;

const tagState = `  const allTags = ["ex-gpu", "ex-nvme", "ex-ssd"];
  let tags = $state.raw<readonly string[]>(["ex-gpu"]);
  const toggle = (tag: string) => {
    tags = tags.includes(tag) ? tags.filter((held) => held !== tag) : [...tags, tag];
  };`;

const tagWords = `<FilterOptions
  label="Tags"
  multiple
  options={allTags.map((tag) => ({
    value: tag,
    label: tag,
    current: tags.includes(tag),
    onselect: () => toggle(tag),
  }))}
/>`;

const spell = (state: readonly string[], markup: string): string =>
  `<script lang="ts">
${state.join("\n\n")}
</script>

${markup}`;

const indent = (text: string): string => text.replaceAll(/^(?=.)/gm, "  ");

/** One status at a time after "All", from the one current at the start. */
export const spellStatusWords = (initial: string | null): string =>
  spell([statusState(initial)], statusWords);

export const tagWordsCode = spell([tagState], tagWords);

export const linksCode = `<FilterOptions
  label="Status"
  options={[
    { value: "All", label: "All", current: false, href: "?" },
    { value: "deployed", label: "deployed", count: "12", current: true, href: "?status=deployed" },
    { value: "ready", label: "ready", count: "4", current: false, href: "?status=ready" },
    { value: "broken", label: "broken", count: "1", current: false, href: "?status=broken" },
  ]}
/>`;

export const inertCode = `<!-- With no \`href\`, each word is text until scripts run. -->
<FilterOptions
  label="Status"
  options={[
    { value: "", label: "All", current: false },
    { value: "deployed", label: "deployed", count: "12", current: false },
    { value: "ready", label: "ready", count: "4", current: true },
    { value: "broken", label: "broken", count: "1", current: false },
  ]}
/>`;

export const excludedCode = `<!-- A word given an \`excludedLabel\` is excluded, and its name says so. -->
<FilterOptions
  label="Status"
  condition="exclusion"
  appliedLabel="none of 1"
  options={[
    { value: "", label: "All", current: false, onselect: clear },
    { value: "deployed", label: "deployed", current: false, onselect: () => choose("deployed") },
    { value: "ready", label: "ready", current: false, onselect: () => choose("ready") },
    {
      value: "broken",
      label: "broken",
      current: false,
      excludedLabel: "broken, excluded",
      onselect: () => choose("broken"),
    },
  ]}
/>`;

export const rightToLeftCode = spell(
  [statusState("deployed"), tagState],
  `<div dir="rtl">
  <FilterOptions.Grid>
${indent(indent(statusWords))}
${indent(indent(tagWords))}
  </FilterOptions.Grid>
</div>`,
);

export const gridCode = spell(
  [statusState("deployed"), tagState],
  `<FilterOptions.Grid>
${indent(statusWords)}
${indent(tagWords)}
  <FilterOptions
    label="Owner"
    options={[
      { value: "Any", label: "Any", current: true, onselect: clearOwner },
      { value: "Has an owner", label: "Has an owner", current: false, onselect: keepOwned },
      { value: "No owner", label: "No owner", current: false, onselect: keepUnowned },
    ]}
  />
</FilterOptions.Grid>`,
);
