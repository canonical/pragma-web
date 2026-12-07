<script lang="ts" module>
  import { MenuContextualIcon } from "@canonical/svelte-icons";
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { fn } from "storybook/test";
  import ContextualMenu from "./ContextualMenu.svelte";
  import type { ContextualMenuEntry } from "./types.js";

  const items = [
    { type: "action", key: "edit", label: "Edit" },
    {
      type: "submenu",
      key: "export",
      label: "Export",
      items: [
        { type: "action", key: "csv", label: "Download CSV" },
        { type: "action", key: "pdf", label: "Download PDF" },
      ],
    },
    { type: "separator", key: "divider" },
    { type: "action", key: "archive", label: "Archive", disabled: true },
  ] satisfies ContextualMenuEntry[];

  const nestedItems = [
    { type: "action", key: "edit", label: "Edit" },
    {
      type: "submenu",
      key: "export",
      label: "Export",
      items: [
        { type: "action", key: "csv", label: "Download CSV" },
        {
          type: "submenu",
          key: "pdf",
          label: "PDF options",
          items: [
            { type: "action", key: "summary", label: "Export summary" },
            { type: "action", key: "full", label: "Export full report" },
          ],
        },
      ],
    },
    {
      type: "submenu",
      key: "share",
      label: "Share",
      items: [{ type: "action", key: "copy", label: "Copy link" }],
    },
  ] satisfies ContextualMenuEntry[];

  const { Story } = defineMeta({
    title: "Components/ContextualMenu",
    component: ContextualMenu,
    tags: ["autodocs"],
    args: { items, onSelect: fn() },
    parameters: {
      layout: "centered",
      // The open menu is a fixed, top-layer popover that would escape an inline preview.
      docs: { story: { inline: false, iframeHeight: "360px" } },
    },
  });
</script>

<Story name="Default">Actions</Story>

<Story name="With icon">
  {#snippet template(args)}
    <ContextualMenu {...args}>
      {#snippet icon()}<MenuContextualIcon aria-hidden="true" />{/snippet}
      Actions
    </ContextualMenu>
  {/snippet}
</Story>

<Story name="Icon only">
  {#snippet template(args)}
    <ContextualMenu {...args} aria-label="More actions for this report">
      {#snippet icon()}<MenuContextualIcon aria-hidden="true" />{/snippet}
    </ContextualMenu>
  {/snippet}
</Story>

<Story name="Nested submenus" args={{ items: nestedItems }}>Actions</Story>

<Story name="Secondary" args={{ importance: "secondary" }}>Actions</Story>

<Story name="Disabled" args={{ disabled: true }}>Actions</Story>

<Story
  name="No actions"
  args={{ items: [{ type: "separator", key: "divider" }] }}
>
  Actions
</Story>

<Story name="Right to left" args={{ dir: "rtl" }}>الإجراءات</Story>
