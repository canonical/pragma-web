<script lang="ts" module>
  import { ICON_NAMES, type IconName } from "@canonical/ds-assets";
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import type { Component as SvelteComponent } from "svelte";
  import * as glyphs from "./glyphs/index.js";
  import Component from "./Icon.svelte";
  import IconProvider from "./IconProvider.svelte";
  import { masked, square } from "./test.fixtures.svelte";
  import type { IconComponentProps } from "./types.js";

  /** `"arrow-down"` → `"ArrowDownIcon"`, the generated component's name. */
  const formatComponentName = (icon: string) =>
    `${icon
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("")}Icon`;

  /** The generated component of a built-in icon. */
  const findGlyph = (icon: string) =>
    (glyphs as Record<string, SvelteComponent<IconComponentProps>>)[
      formatComponentName(icon)
    ];

  /** Custom icon names, which a real application declares in `CustomIcons`. */
  const maasSquare = "maas-square" as IconName;
  const maasFrame = "maas-frame" as IconName;

  /**
   * Icons are visual symbols that represent actions, objects, or concepts.
   */
  const { Story } = defineMeta({
    title: "components/Icon",
    component: Component,
    tags: ["autodocs"],
    argTypes: {
      icon: {
        options: ICON_NAMES,
        control: { type: "select" },
        description: "The name of the icon to display.",
      },
      children: { control: false },
    },
    parameters: {
      docs: {
        description: {
          component:
            "Icons are visual symbols that represent actions, objects, or concepts. Each `@canonical/ds-assets` icon is a component (`UserIcon`, `WarningIcon`, …) that carries its own glyph, so it draws on first paint without a request, and only the icons an application imports ship. `Icon` is their shared base, and the base for an application's own icons.",
        },
      },
    },
  });
</script>

<Story name="Default" args={{ icon: "user" }}>
  {#snippet template({ icon, children: _, ...args })}
    {@const Glyph = findGlyph(icon ?? "user")}
    <Glyph {...args} />
  {/snippet}
</Story>

<Story
  name="Size"
  parameters={{
    docs: {
      description: {
        story: "Icons are sized relative to the `font-size` of their container.",
      },
    },
  }}
>
  {#snippet template()}
    <div>
      <h1>Button&nbsp;<glyphs.LinkIcon /></h1>
      <h2>Variants&nbsp;<glyphs.LinkIcon /></h2>
      <h3>Positive&nbsp;<glyphs.LinkIcon /></h3>
      <h4>Usage&nbsp;<glyphs.LinkIcon /></h4>
      <h5>When to use&nbsp;<glyphs.LinkIcon /></h5>
      <h6>
        To indicate a positive and/or prominent action&nbsp;<glyphs.LinkIcon />
      </h6>
    </div>
  {/snippet}
</Story>

<Story
  name="Color"
  parameters={{
    docs: {
      description: {
        story:
          "Icons inherit the color of their parent element. Set `color` on a parent element to change the icon color.",
      },
    },
  }}
>
  {#snippet template()}
    <div>
      <p style="color: blue;">Blue<glyphs.UserIcon /></p>
      <p style="color: red;">Red<glyphs.UserIcon /></p>
      <p style="color: green;">Green<glyphs.UserIcon /></p>
    </div>
  {/snippet}
</Story>

<Story
  name="Shared symbols"
  parameters={{
    docs: {
      description: {
        story:
          "Inside an `IconProvider`, the first instance of each icon stamps its glyph as a `<symbol>` and every other instance references it, so a repeated icon carries its paths once. Wrap the application root in one.",
      },
    },
  }}
>
  {#snippet template()}
    <IconProvider>
      <ul>
        {#each ["Alice", "Bob", "Carol"] as name (name)}
          <li><glyphs.UserIcon /> {name} <glyphs.SuccessFillIcon aria-label="Active" /></li>
        {/each}
      </ul>
    </IconProvider>
  {/snippet}
</Story>

<Story
  name="Custom icon"
  parameters={{
    docs: {
      description: {
        story:
          "An application's own icon passes its SVG content to `Icon` as `children`: a 16x16 viewBox and `currentColor` fills. Declare its name in the `CustomIcons` interface of `@canonical/ds-assets` and prefix it with the product (`maas-`). The content receives the symbol id: prefix any id inside it, such as a mask, with it.",
      },
    },
  }}
>
  {#snippet template()}
    <p>
      <Component icon={maasSquare} children={square} />
      <Component icon={maasFrame} children={masked} />
    </p>
  {/snippet}
</Story>

<Story
  name="All icons"
  parameters={{
    docs: {
      description: {
        story: "Every icon `@canonical/ds-assets` ships, by component name.",
      },
    },
  }}
>
  {#snippet template()}
    <IconProvider>
      <ul style="display: grid; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); gap: 0.5rem; list-style: none; padding: 0;">
        {#each ICON_NAMES as icon (icon)}
          {@const Glyph = findGlyph(icon)}
          <li><Glyph /> <code>{formatComponentName(icon)}</code></li>
        {/each}
      </ul>
    </IconProvider>
  {/snippet}
</Story>
