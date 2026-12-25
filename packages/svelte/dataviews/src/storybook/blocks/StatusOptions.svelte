<script lang="ts">
  let {
    selected = $bindable(),
    values,
  }: {
    /** The values ticked; bindable. */
    selected: string[];
    /** The values offered, each with its count. */
    values: readonly { readonly value: string; readonly count: number }[];
  } = $props();
</script>

<div style="display: grid">{#each values as { value, count } (value)}<label style="display: flex; align-items: center; gap: var(--dimension-100); min-block-size: var(--dimension-300)"><input type="checkbox" name="status" {value} bind:group={selected} />{value}<span style="position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%)">{", "}</span><span style="color: var(--color-text-muted)">{count}</span></label>{/each}</div>

<!-- @component
A checkbox list whose counts are part of each checkbox's name, such as
"deployed, 12". Each choice commits as it is ticked.
-->
