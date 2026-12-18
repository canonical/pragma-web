<script lang="ts">
  import { untrack } from "svelte";
  import { NumberInput } from "../../../../subcomponent/NumberInput/index.js";
  import clampToSlider from "./clampToSlider.js";
  import computeRangeDefault from "./computeRangeDefault.js";
  import type { RangeControlProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds range-control";

  let {
    id,
    class: className,
    style,
    min,
    max,
    step,
    sliderLabel,
    defaultValue,
    required: _required,
    "aria-required": _ariaRequired,
    value = $bindable(),
    ...numberProps
  }: RangeControlProps = $props();

  // A range always has a value, as the native range input does, so it is
  // never required. The number input takes the default as its `defaultValue`,
  // which a form reset restores to the binding.
  const fallback = $derived(computeRangeDefault(min, max, step, defaultValue));
  // Written at once, not only when the browser mounts the input, so the
  // server renders the default too and a post without JavaScript carries it.
  if (untrack(() => value) == null) value = untrack(() => fallback);

  // The slider is client-only: without JavaScript only the working number
  // input is shown, never a slider that cannot stay in sync.
  let mounted = $state(false);
  // Marks the component mounted once it runs in the browser.
  $effect(() => {
    mounted = true;
  });

  const sliderValue = $derived(clampToSlider(value, min, max));
  const resolvedSliderLabel = $derived(
    sliderLabel ?? `${numberProps.name} (slider)`,
  );
</script>

<!--
  The number input is canonical: it carries the field name and ID, is the
  target of the field label, and submits without JavaScript. The slider is an
  enhancement with its own accessible name and no `name`, so it never submits.
--><div {style} class={[componentCssClassName, className]}><NumberInput {...numberProps} {id} class="range-number" {min} {max} {step} defaultValue={fallback} bind:value />{#if mounted}<input
      type="range"
      class="ds range range-slider"
      aria-label={resolvedSliderLabel}
      {min}
      {max}
      {step}
      value={sliderValue}
      disabled={numberProps.disabled}
      oninput={(event) => (value = event.currentTarget.valueAsNumber)}
    />{/if}</div>

<!-- @component
A canonical number input paired with a client-only slider that mirrors it. Bind
`value` for two-way binding. Like the native range input it always has a value:
without one it takes `defaultValue`, else the midpoint of `min` and `max` on
the nearest step, and `required` does not apply.
-->
