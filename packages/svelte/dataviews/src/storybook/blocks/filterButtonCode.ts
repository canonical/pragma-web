/** The filter button's stories, as the query bar would draw them. */

/** The statuses a panel offers, and what of them is ticked. */
const spellState = (initial: readonly string[]): string => `<script lang="ts">
  const statuses = ["deployed", "ready", "commissioning", "broken"];
  let selected = $state<string[]>(${JSON.stringify(initial)});
</script>`;

const checkboxes = `  {#each statuses as value (value)}
    <label><input type="checkbox" name="status" {value} bind:group={selected} />{value}</label>
  {/each}`;

const spellButton = (condition: string, words: string): string =>
  `<FilterButton
  label="Status"${condition}
  applied={selected.length}
  appliedLabel="${words}"
>
${checkboxes}
</FilterButton>`;

/** The status filter, over the statuses ticked as the story starts. */
export const spellStatusFilter = (initial: readonly string[] = []): string =>
  `${spellState(initial)}

${spellButton("", "{selected.length} applied")}`;

export const conditionsCode = `${spellState(["deployed", "ready"])}

{#each ["inclusion", "exclusion", "match", "range", "presence"] as const as condition (condition)}
  <FilterButton
    label="Status"
    {condition}
    applied={selected.length}
    appliedLabel={condition === "exclusion" ? \`none of \${selected.length}\` : \`\${selected.length} applied\`}
  >
  ${checkboxes.replaceAll("\n", "\n  ")}
  </FilterButton>
{/each}`;

export const longListCode = `<script lang="ts">
  const pools = Array.from({ length: 24 }, (_, index) => \`pool-\${index + 1}\`);
  let selected = $state<string[]>([]);
  let search = $state("");
  const shown = $derived(pools.filter((pool) => pool.includes(search)));
</script>

<FilterButton label="Pool" applied={selected.length} appliedLabel="{selected.length} applied">
  <input type="search" aria-label="Search pools" bind:value={search} />
  {#each shown as value (value)}
    <label><input type="checkbox" name="pool" {value} bind:group={selected} />{value}</label>
  {/each}
</FilterButton>`;

export const disabledCode = `<FilterButton
  label="Status"
  condition="exclusion"
  applied={2}
  appliedLabel="2 applied"
  disabled
>
  Options
</FilterButton>`;

export const densityCode = `${spellState(["ready"])}

<!-- The scope's own class sets the density: comfortable, or dense. -->
<div class="dense">
  ${spellButton("", "{selected.length} applied").replaceAll("\n", "\n  ")}
</div>`;

export const rightToLeftCode = `${spellState(["deployed", "ready"])}

<div dir="rtl">
  ${spellButton('\n  condition="exclusion"', "none of {selected.length}").replaceAll("\n", "\n  ")}
</div>`;

export const withoutScriptsCode = `<!-- The panel is a native popover: the button opens it with no script, and the
form in it submits. -->
<FilterButton label="Status" applied={1} appliedLabel="1 applied">
  <form method="get">
    {#each ["deployed", "ready", "commissioning", "broken"] as value (value)}
      <label><input type="checkbox" name="status" {value} checked={value === "ready"} />{value}</label>
    {/each}
    <button type="submit" class="ds button secondary">Apply</button>
  </form>
</FilterButton>`;

export const onToggleCode = `<script lang="ts">
  let heard = $state("closed");
</script>

<FilterButton label="Status" ontoggle={(event) => { heard = event.newState; }}>Options</FilterButton>
<output>{heard}</output>`;

export const openedCode = `<script lang="ts">
  let open = $state(false);
</script>

<FilterButton label="Status" bind:open>Options</FilterButton>
<button type="button" class="ds button secondary" onclick={() => { open = true; }}>
  Open the status filter
</button>`;
