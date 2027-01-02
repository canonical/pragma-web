<script lang="ts" module>
  import { ICON_NAMES } from "@canonical/ds-assets";
  import { MODIFIER_FAMILIES } from "@canonical/ds-types";
  import { defineMeta } from "@storybook/svelte-vite";
  import { Badge } from "../Badge/index.js";
  import Tag from "./Tag.svelte";

  // Svelte 5 Storybook autodocs do not currently pick up component docs from
  // the component source reliably, so we inject the description here instead:
  // https://github.com/storybookjs/storybook/discussions/34104#discussioncomment-16084065

  /**
   * The tag component is a compact, non-interactive visual element used to
   * categorize content or indicate a status. Its primary role is metadata
   * visualization. While it has similar visual properties to the Chip, it is
   * purely informational and does not trigger actions or allow for removal.
   *
   * Use a Chip instead when the user can activate or dismiss the item.
   *
   * The full `lead: value` text is exposed as a native tooltip, so a truncated
   * value stays readable.
   *
   * `import { Tag } from "@canonical/svelte-ds-global";`
   */
  const { Story } = defineMeta({
    title: "Components/Tag",
    component: Tag,
    tags: ["autodocs"],
    args: {
      value: "Ubuntu",
    },
    // Storybook infers each prop's options from its type, but offers no way
    // to unset an optional prop, so these add an `undefined` option.
    argTypes: {
      severity: {
        options: [undefined, ...MODIFIER_FAMILIES.severity],
        control: { type: "radio" },
      },
      release: {
        options: [undefined, ...MODIFIER_FAMILIES.release],
        control: { type: "radio" },
      },
      icon: {
        options: [undefined, ...ICON_NAMES],
        control: { type: "select" },
      },
      // A snippet cannot be edited from the controls panel.
      badge: { control: false },
    },
  });
</script>

<!--
  A tag shows read-only metadata. It takes no action and no focus; use a
  `Chip` when the user can activate or dismiss the item.
-->

<Story name="Default" />

<!-- A lead names the attribute the value belongs to. -->

<Story name="WithLead" args={{ lead: "Status", value: "Active" }} />

<!-- A leading icon from the design-system icon set. -->

<Story name="WithIcon" args={{ icon: "archive", value: "Archived" }} />

<!-- A badge follows the value, for example to show a count. -->

<Story name="WithBadge" args={{ lead: "Projects", value: "Active" }}>
  {#snippet template(args)}
    {#snippet badge()}
      <Badge value={3} />
    {/snippet}
    <Tag {...args} {badge} />
  {/snippet}
</Story>

<!--
  Severity modifiers reflect a condition of the tag's subject. The first tag
  is the neutral default, with no modifier.
-->

<Story name="Severity" parameters={{ controls: { disable: true } }}>
  {#snippet template(args)}
    <div style="display: flex; gap: var(--dimension-050);">
      <Tag {...args} lead="Status" value="neutral" />
      {#each MODIFIER_FAMILIES.severity as severity (severity)}
        <Tag {...args} lead="Status" value={severity} {severity} />
      {/each}
    </div>
  {/snippet}
</Story>

<!-- Release modifiers indicate the maturity stage of the tag's subject. -->

<Story name="Release" parameters={{ controls: { disable: true } }}>
  {#snippet template(args)}
    <div style="display: flex; gap: var(--dimension-050);">
      {#each MODIFIER_FAMILIES.release as release (release)}
        <Tag {...args} lead="Stage" value={release} {release} />
      {/each}
    </div>
  {/snippet}
</Story>

<!--
  When its container is too narrow, the value is truncated. The full text stays
  available as a native tooltip. Avoid truncation where possible.
-->

<Story
  name="Truncated"
  args={{
    lead: "Description",
    value: "A very long value that does not fit in its container",
  }}
>
  {#snippet template(args)}
    <div style="inline-size: 14rem;">
      <Tag {...args} />
    </div>
  {/snippet}
</Story>
