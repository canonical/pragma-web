<script lang="ts">
  import { CheckboxField } from "../lib/component/CheckboxField/index.js";
  import { CheckboxInput } from "../lib/subcomponent/CheckboxInput/index.js";
  import { RadioInput } from "../lib/subcomponent/RadioInput/index.js";
  import type { FormOwner } from "../lib/utils/owner/types.js";

  // Renders one input per choice, every one bound to a shared group: an array
  // for checkboxes, a string for radios. With an owner, the group is the
  // owner's value at `name`, bound through an accessor as the docs show.
  let {
    kind,
    choices,
    name = "group",
    owner,
    selected = $bindable(),
    picked = $bindable(),
    hidden = [],
  }: {
    kind: "checkbox" | "radio" | "field";
    choices: (string | undefined)[];
    name?: string;
    owner?: FormOwner;
    selected?: string[];
    picked?: string;
    hidden?: string[];
  } = $props();

  const owned = {
    get selected() {
      return owner?.values[name] as string[];
    },
    set selected(next: string[]) {
      owner?.setValue(name, next);
    },
    get picked() {
      return owner?.values[name] as string;
    },
    set picked(next: string) {
      owner?.setValue(name, next);
    },
  };
</script>

{#each choices as choice, index (index)}
  {@const label = choice ?? "default"}
  {#if kind === "radio" && owner}
    <RadioInput id={`${name}-${index}`} {name} value={choice} aria-label={label} bind:group={owned.picked} />
  {:else if kind === "radio"}
    <RadioInput id={`${name}-${index}`} {name} value={choice} aria-label={label} bind:group={picked} />
  {:else if kind === "checkbox" && owner}
    <CheckboxInput {name} value={choice} aria-label={label} bind:group={owned.selected} />
  {:else if kind === "checkbox"}
    <CheckboxInput {name} value={choice} aria-label={label} bind:group={selected} />
  {:else}
    <CheckboxField
      {name}
      controlValue={choice}
      controlLabel={label}
      condition={() => !hidden.includes(label)}
      bind:group={selected}
    />
  {/if}
{/each}
<output data-testid="bound">{JSON.stringify(owner ? owner.values[name] : (selected ?? picked ?? null))}</output>
