<script lang="ts" module>
  import { createHelpItem } from "@canonical/svelte-ds-app";
  import type { IconComponentProps } from "@canonical/svelte-ds-global";
  import {
    BookIcon,
    ConnectedIcon,
    ContainersIcon,
    SettingsIcon,
    SwitcherDashboardIcon,
  } from "@canonical/svelte-ds-global";
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import { expect, within } from "storybook/test";
  import Component from "./ApplicationShell.svelte";

  const { Story } = defineMeta({
    title: "common/ApplicationShell",
    component: Component,
    parameters: { layout: "fullscreen" },
    args: {
      label: "Dashboard",
      currentUrl: "/",
      root: {
        key: "root",
        items: [
          {
            key: "pages",
            items: [
              { url: "/", label: "Overview", icon: switcherDashboardIcon },
              {
                url: "/dashboard/instances",
                label: "Instances",
                icon: containersIcon,
              },
              {
                url: "/dashboard/settings",
                label: "Settings",
                icon: settingsIcon,
              },
            ],
          },
          {
            key: "networking",
            label: "Networking",
            items: [
              {
                key: "networks",
                label: "Networks",
                icon: connectedIcon,
                disabled: true,
              },
            ],
          },
          {
            key: "help-group",
            items: [createHelpItem("https://ubuntu.com/legal")],
          },
        ],
      },
      footerRoot: {
        key: "footer",
        items: [
          { url: "/guides/router-core", label: "Router guide", icon: bookIcon },
        ],
      },
    },
  });
</script>

{#snippet template(args: import("./types.js").ApplicationShellProps)}
  <div style="block-size: 100dvh; display: grid;">
    <Component {...args}><h1>Page content</h1></Component>
  </div>
{/snippet}

<!-- The application layout with the side navigation following the page: the
     item for the current URL is marked as the current page. -->
<Story
  name="Default"
  {template}
  play={async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const navigation = canvas.getByRole("navigation", { name: args.label });

    await expect(
      within(navigation).getByRole("link", { name: "Overview" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("main")).toHaveAttribute(
      "id",
      "main-content",
    );
  }}
/>

<!-- Without footer rows, the side navigation shows no footer. -->
<Story name="WithoutFooter" {template} args={{ footerRoot: undefined }} />

{#snippet bookIcon(iconProps: IconComponentProps)}<BookIcon {...iconProps} />{/snippet}
{#snippet connectedIcon(iconProps: IconComponentProps)}<ConnectedIcon {...iconProps} />{/snippet}
{#snippet containersIcon(iconProps: IconComponentProps)}<ContainersIcon {...iconProps} />{/snippet}
{#snippet settingsIcon(iconProps: IconComponentProps)}<SettingsIcon {...iconProps} />{/snippet}
{#snippet switcherDashboardIcon(iconProps: IconComponentProps)}<SwitcherDashboardIcon {...iconProps} />{/snippet}
