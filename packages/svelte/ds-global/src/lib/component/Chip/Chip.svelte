<script lang="ts">
  import { Icon } from "./common/index.js";
  import type { ChipProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds chip";

  const {
    class: className,
    value,
    lead,
    icon,
    badge,
    severity,
    release,
    ondismiss,
    dismissProps,
    ...rest
  }: ChipProps = $props();

  const text = $derived(lead ? `${lead}: ${value}` : value);
</script>

<!--
  The blocks sit flush against the tags so Svelte adds no whitespace between
  the parts; the one space after the lead keeps the text readable as
  "lead: value" when copied.

  On the dismiss control, `type` and `aria-label` are defaults placed before
  the spread, so a caller can override either through `dismissProps`;
  `onclick` comes after it, so `ondismiss` stays the control's one handler.
-->
{#snippet content()}{#if icon}
    <span class="icon"><Icon {icon} /></span>
  {/if}{#if lead}
    <span class="lead">{`${lead}:`}</span>{" "}
  {/if}<span class="value">{value}</span>{#if badge}
    <span class="badge">{@render badge()}</span>
  {/if}{#if ondismiss}
    <button
      type="button"
      aria-label={`Dismiss ${text}`}
      {...dismissProps}
      onclick={ondismiss}
      class={["ds chip-dismiss", dismissProps?.class]}
    ><Icon icon="close" /></button>
  {/if}{/snippet}

<!--
  An action chip renders a <button>, a dismissible chip a <span>. `type` and
  `title` are defaults placed before the spread, so a caller can still
  override either through the native prop.
-->
{#if rest.onclick}
  <button
    type="button"
    title={text}
    {...rest}
    class={[componentCssClassName, severity, release, className]}
  >{@render content()}</button>
{:else}
  <span
    title={text}
    {...rest}
    class={[componentCssClassName, severity, release, className]}
  >{@render content()}</span>
{/if}

<!-- @component
A chip is a compact, interactive component used to represent an attribute,
entity, while facilitating secondary actions. Chips elevate specific
information in the visual hierarchy, such as categories or selected tags,
allowing users to trigger contextual behaviors like filtering, triggering a
Popover, selection, or dismissal. Unlike the Tag, chips are always
actionable. Chips should complement, rather than replace, the primary page
actions.

A chip has exactly one action, and it decides which of two ways the chip is
used:

- **Action chip**: pass `onclick`. The whole chip is a `<button>` and takes
  focus, for example to apply a filter or open a popover.
- **Dismissible chip**: pass `ondismiss` instead. The chip is a `<span>` and
  only its dismiss control takes focus, for example to remove an applied
  filter. Native props for that control, such as `disabled` or a custom
  `aria-label`, go through `dismissProps`.

The full `lead: value` text is exposed as a native tooltip, so a truncated
value stays readable.

`import { Chip } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Chip lead="Owner" value="Bob" onclick={() => filterBy("Bob")} />
<Chip lead="Owner" value="Bob" ondismiss={() => removeFilter("Bob")} />
```

@implements ds:global.component.chip
-->
