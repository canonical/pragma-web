<script lang="ts">
  import { Icon } from "./common/index.js";
  import type { TagProps } from "./types.js";
  import "./styles.css";

  const componentCssClassName = "ds tag";

  const {
    class: className,
    value,
    lead,
    icon,
    badge,
    severity,
    release,
    ...rest
  }: TagProps = $props();
</script>

<!--
  `title` is a default placed before the spread, so a caller can still
  override it through the native prop. The blocks sit flush against the tags
  so Svelte adds no whitespace between the parts; the one space after the lead
  keeps the text readable as "lead: value" when copied.
-->
<span
  title={lead ? `${lead}: ${value}` : value}
  {...rest}
  class={[componentCssClassName, severity, release, className]}
>{#if icon}
    <span class="icon"><Icon {icon} /></span>
  {/if}{#if lead}
    <span class="lead">{`${lead}:`}</span>{" "}
  {/if}<span class="value">{value}</span>{#if badge}
    <span class="badge">{@render badge()}</span>
  {/if}</span>

<!-- @component
The tag component is a compact, non-interactive visual element used to
categorize content or indicate a status. Its primary role is metadata
visualization. While it has similar visual properties to the Chip, it is
purely informational and does not trigger actions or allow for removal.

Use a Chip instead when the user can activate or dismiss the item.

The full `lead: value` text is exposed as a native tooltip, so a truncated
value stays readable.

`import { Tag } from "@canonical/svelte-ds-global";`

## Example Usage
```svelte
<Tag lead="Status" value="Active" severity="information" />
```

@implements ds:global.component.tag
-->
