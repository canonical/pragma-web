<script lang="ts" module>
  import { ICON_NAMES } from "@canonical/ds-assets";
  import { MODIFIER_FAMILIES } from "@canonical/ds-types";
  import { defineMeta } from "@storybook/svelte-vite";
  import { fn } from "storybook/test";
  import { Badge } from "../Badge/index.js";
  import Chip from "./Chip.svelte";
  import type { ChipProps } from "./types.js";

  /**
   * The props both kinds of chip share, picked from the story args. Spreading
   * the union-typed args directly fails type-checking, and picking from the
   * whole union is too complex for TypeScript, so they are picked from one
   * side of it.
   */
  const pickSharedArgs = ({
    value,
    lead,
    icon,
    badge,
    severity,
    release,
  }: Pick<
    Extract<ChipProps, { ondismiss: () => void }>,
    "value" | "lead" | "icon" | "badge" | "severity" | "release"
  >) => ({
    value,
    lead,
    icon,
    badge,
    severity,
    release,
  });

  // Svelte 5 Storybook autodocs do not currently pick up component docs from
  // the component source reliably, so we inject the description here instead:
  // https://github.com/storybookjs/storybook/discussions/34104#discussioncomment-16084065

  /**
   * A chip is a compact, interactive component used to represent an attribute,
   * entity, while facilitating secondary actions. Chips elevate specific
   * information in the visual hierarchy, such as categories or selected tags,
   * allowing users to trigger contextual behaviors like filtering, triggering a
   * Popover, selection, or dismissal. Unlike the Tag, chips are always
   * actionable. Chips should complement, rather than replace, the primary page
   * actions.
   *
   * A chip has exactly one action, and it decides which of two ways the chip is
   * used:
   *
   * - **Action chip**: pass `onclick`. The whole chip is a `<button>` and takes
   *   focus, for example to apply a filter or open a popover.
   * - **Dismissible chip**: pass `ondismiss` instead. The chip is a `<span>` and
   *   only its dismiss control takes focus, for example to remove an applied
   *   filter. Native props for that control, such as `disabled` or a custom
   *   `aria-label`, go through `dismissProps`.
   *
   * The full `lead: value` text is exposed as a native tooltip, so a truncated
   * value stays readable.
   *
   * `import { Chip } from "@canonical/svelte-ds-global";`
   */
  const { Story } = defineMeta({
    title: "Components/Chip",
    component: Chip,
    tags: ["autodocs"],
    args: {
      value: "Ubuntu",
      onclick: fn(),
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
      disabled: { control: { type: "boolean" } },
      // A snippet or a handler cannot be edited from the controls panel.
      badge: { control: false },
      onclick: { control: false },
      ondismiss: {
        control: false,
        description:
          "Called when the dismiss button is clicked. Makes the chip dismissible; cannot be combined with `onclick`.",
      },
      dismissProps: {
        control: false,
        description:
          'Props forwarded to the dismiss button, for example `{ disabled: true }` or a custom `aria-label`. By default the button is named after the chip\'s text: "Dismiss Owner: Bob".',
      },
    },
  });

  // Controls for props a story hardcodes would have no effect, so they are
  // disabled in those stories.
  const dismissibleParameters = {
    controls: { exclude: ["onclick", "disabled", "lead", "value"] },
  };
</script>

{#snippet badge()}
  <Badge value={3} />
{/snippet}

<!--
  **Action chip.** `onclick` is the chip's one action: the whole chip is a
  `<button>` that takes focus, and activating it runs the action, such as
  applying a filter. A chip has exactly one action — either `onclick` or
  `ondismiss`. Both, or neither, is a type error; read-only metadata belongs
  on a `Tag`.
-->

<Story name="Default" />

<!--
  **A chip has exactly one action — either/or.** Left: `onclick` makes the
  chip itself the action. Right: `ondismiss` makes only the chip's dismiss
  control the action. Passing both, or neither, is a type error.
-->

<Story name="ActionOrDismiss" parameters={{ controls: { disable: true } }}>
  {#snippet template(args)}
    <div style="display: flex; gap: var(--dimension-100);">
      <Chip
        {...pickSharedArgs(args)}
        lead="Owner"
        value="Bob"
        onclick={args.onclick ?? fn()}
      />
      <Chip
        {...pickSharedArgs(args)}
        lead="Owner"
        value="Bob"
        ondismiss={fn()}
      />
    </div>
  {/snippet}
</Story>

<!--
  **Dismissible chip.** `ondismiss` is the chip's one action: the chip itself
  is a `<span>`, and only its dismiss control takes focus, for example to
  remove an applied filter. Native props for the control go through
  `dismissProps`.
-->

<Story name="Dismissible" parameters={dismissibleParameters}>
  {#snippet template(args)}
    <Chip
      {...pickSharedArgs(args)}
      lead="Owner"
      value="Bob"
      ondismiss={fn()}
    />
  {/snippet}
</Story>

<!-- A lead names the attribute the value belongs to. -->

<Story name="WithLead" args={{ lead: "Category" }} />

<!-- A leading icon from the design-system icon set. -->

<Story name="WithIcon" args={{ icon: "archive", value: "Archive" }} />

<!-- A badge follows the value, for example to show a count. -->

<Story name="WithBadge" args={{ lead: "Projects", badge }} />

<!--
  Severity modifiers reflect a condition of the chip's subject. The first
  row shows the action chips at full strength; the second row shows the same
  chips **disabled**, each severity in its disabled tint.
-->

<Story name="Severity" parameters={{ controls: { disable: true } }}>
  {#snippet template(args)}
    <div
      style="display: flex; flex-direction: column; gap: var(--dimension-100);"
    >
      {#each [false, true] as disabled (disabled)}
        <div style="display: flex; gap: var(--dimension-050);">
          <Chip
            {...pickSharedArgs(args)}
            {disabled}
            lead="Status"
            value="neutral"
            onclick={args.onclick ?? fn()}
          />
          {#each MODIFIER_FAMILIES.severity as severity (severity)}
            <Chip
              {...pickSharedArgs(args)}
              {disabled}
              lead="Status"
              value={severity}
              {severity}
              onclick={args.onclick ?? fn()}
            />
          {/each}
        </div>
      {/each}
    </div>
  {/snippet}
</Story>

<!--
  Release modifiers indicate the maturity stage of the chip's subject. The
  first row shows the action chips at full strength; the second row shows the
  same chips **disabled**.
-->

<Story name="Release" parameters={{ controls: { disable: true } }}>
  {#snippet template(args)}
    <div
      style="display: flex; flex-direction: column; gap: var(--dimension-100);"
    >
      {#each [false, true] as disabled (disabled)}
        <div style="display: flex; gap: var(--dimension-050);">
          {#each MODIFIER_FAMILIES.release as release (release)}
            <Chip
              {...pickSharedArgs(args)}
              {disabled}
              lead="Stage"
              value={release}
              {release}
              onclick={args.onclick ?? fn()}
            />
          {/each}
        </div>
      {/each}
    </div>
  {/snippet}
</Story>

<!-- A disabled action chip cannot be activated. -->

<Story
  name="Disabled"
  args={{ lead: "Category", disabled: true }}
  argTypes={{ disabled: { control: false } }}
/>

<!--
  Disabling the dismiss control disables the whole chip, for example while the
  removal is saving.
-->

<Story name="DismissibleDisabled" parameters={dismissibleParameters}>
  {#snippet template(args)}
    <Chip
      {...pickSharedArgs(args)}
      lead="Owner"
      value="Bob"
      ondismiss={fn()}
      dismissProps={{ disabled: true }}
    />
  {/snippet}
</Story>

<!--
  **Customizing the dismiss control.** `dismissProps` forwards native button
  props to the control. Left: a custom `aria-label` gives the ✕ an accessible
  name of its own, for when the chip's text is not context enough. Right: any
  other native prop works the same way, here a `title` tooltip. The control's
  default name is derived from the chip's own `lead: value` text.
-->

<Story name="DismissProps" parameters={dismissibleParameters}>
  {#snippet template(args)}
    <div style="display: flex; gap: var(--dimension-100);">
      <Chip
        {...pickSharedArgs(args)}
        lead="Owner"
        value="Bob"
        ondismiss={fn()}
        dismissProps={{ "aria-label": "Remove the Owner filter" }}
      />
      <Chip
        {...pickSharedArgs(args)}
        lead="Stage"
        value="Beta"
        ondismiss={fn()}
        dismissProps={{ title: "Remove this filter" }}
      />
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
    <!-- `disabled` exists only on the action chip's side of the props union. -->
    <div style="inline-size: 14rem;">
      <Chip
        {...pickSharedArgs(args)}
        disabled={"disabled" in args ? args.disabled : undefined}
        onclick={args.onclick ?? fn()}
      />
    </div>
  {/snippet}
</Story>
