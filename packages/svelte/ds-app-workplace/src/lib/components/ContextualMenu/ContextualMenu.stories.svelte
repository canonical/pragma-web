<script lang="ts" module>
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
    args: { items, label: "More actions for this report", onSelect: fn() },
    parameters: {
      layout: "centered",
      // The open menu is a fixed, top-layer popover that would escape an inline preview.
      docs: { story: { inline: false, iframeHeight: "360px" } },
    },
  });
</script>

<Story name="Default" />

<Story name="Nested submenus" args={{ items: nestedItems }} />

<Story name="Secondary" args={{ importance: "secondary" }} />

<Story name="Disabled" args={{ disabled: true }} />

<Story
  name="No actions"
  args={{ items: [{ type: "separator", key: "divider" }] }}
/>

<Story name="Right to left" args={{ dir: "rtl" }} />
