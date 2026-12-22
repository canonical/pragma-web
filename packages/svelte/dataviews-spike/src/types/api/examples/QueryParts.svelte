<script lang="ts">
  // The query blocks without a provider, as their stories show them.
  import {
    FilterButton,
    FilterOptions,
    QueryChip,
    QueryChips,
    QueryInput,
  } from "../private.js";

  let text = $state("");
  let cores = $state("8");
  let item = $state("status");
  let isOpen = $state(false);
</script>

<QueryInput
  label="Machines query"
  bind:value={text}
  bind:activeItem={item}
  options={[{ id: "status", label: "status" }]}
  onoptionselect={(id) => (text = id)}
  hiddenLabel={(count) => `+${count} more`}
  onclear={() => (text = "")}
  clearLabel="Clear"
  placeholder="Filter"
>
  <QueryChips label="Filters">
    <QueryChip
      id="status"
      label="status is failed"
      onremove={() => {}}
      removeLabel="Remove status is failed"
    >
      <QueryChip.Segment>status</QueryChip.Segment>
      <QueryChip.Segment label="is" condition="inclusion">=</QueryChip.Segment>
      <QueryChip.Segment onactivate={() => {}}>failed</QueryChip.Segment>
      <QueryChip.Entry label="Value for cores" bind:value={cores} />
    </QueryChip>
  </QueryChips>
</QueryInput>
<FilterButton
  label="Status"
  bind:open={isOpen}
  applied={2}
  appliedLabel="2 applied"
  ontoggle={(event) => event.newState}
>
  <button type="button" onclick={() => (isOpen = false)}>Done</button>
</FilterButton>
<FilterOptions.Grid>
  <FilterOptions
    label="Status"
    options={[{ value: "failed", label: "failed", href: "?a", current: true }]}
  >
    {#snippet link({ children, ...props })}
      <a {...props} data-sveltekit-replacestate>{@render children?.()}</a>
    {/snippet}
  </FilterOptions>
</FilterOptions.Grid>
