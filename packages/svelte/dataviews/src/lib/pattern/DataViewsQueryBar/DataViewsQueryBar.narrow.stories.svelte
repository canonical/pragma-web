<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import BarMachines from "../../../storybook/bar/BarMachines.svelte";
  import { actionBarCode } from "../../../storybook/bar/barCode.js";
  import {
    NARROW_QUERY,
    PHONE_SIZE,
  } from "../../../storybook/bar/constants.js";
  import followInFrame from "../../../storybook/bar/followInFrame.js";
  import readFrameQuery from "../../../storybook/bar/readFrameQuery.js";
  import ServedBar from "../../../storybook/bar/ServedBar.svelte";
  import showBarCode from "../../../storybook/bar/showBarCode.js";
  import type { BarStoryArgs } from "../../../storybook/bar/types.js";
  import { withAppScope } from "../../../storybook/decorators.js";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import DataViewsQueryBar from "./DataViewsQueryBar.svelte";

  /**
   * Below a container width of 37.5rem the chips give way to the search-only
   * entry and a summary button, which opens the sheet: the applied chips,
   * "Add filter" and the filters form.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/QueryBar/Narrow",
    tags: ["experimental"],
    component: DataViewsQueryBar as Component<BarStoryArgs>,
    decorators: [withAppScope],
    // The suggestions are a popover in the top layer, which escapes every
    // container, so each docs preview gets its own iframe.
    parameters: {
      docs: { story: { inline: false, iframeHeight: "560px" } },
    },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const playNarrow: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const summary = await canvas.findByRole("button", {
      name: "Filters, 2 applied",
    });
    await expect(summary).toBeVisible();
    await expect(summary).toHaveAttribute("command", "show-modal");
  };

  const playSheetOpen: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const summary = await canvas.findByRole("button", {
      name: "Filters, 2 applied",
    });
    await expect(summary).toBeVisible();
    await userEvent.click(summary);
    const sheet = within(
      await waitFor(() =>
        within(canvasElement.ownerDocument.body).getByRole("dialog", {
          name: "Filter machines",
        }),
      ),
    );
    await userEvent.click(sheet.getByRole("button", { name: "Add filter" }));
    await userEvent.click(sheet.getByRole("option", { name: "status" }));
    await expect(
      sheet.getByRole("listbox", { name: "Choose an operator for status" }),
    ).toBeVisible();
  };

  const playRowsSelected: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("2 machines selected")).toBeVisible();
    await expect(
      await canvas.findByRole("button", { name: "Filters, 2 applied" }),
    ).toBeVisible();
  };

  const playNoJavaScriptHref: Play = async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Filters, 2 applied" }),
    ).toHaveAttribute("command", "show-modal");
  };
</script>

<!-- The chips give way to the search-only entry and a summary button, "Filters, 2 applied", which opens the sheet. Every change applies at once, and the rows behind update. The bar stands at a phone's width. -->
<Story name="Narrow" play={playNarrow} parameters={showBarCode({ query: NARROW_QUERY, inlineSize: PHONE_SIZE })}>
  {#snippet template(args)}<BarMachines {...args} query={NARROW_QUERY} inlineSize={PHONE_SIZE} />{/snippet}
</Story>

<!-- The summary button pressed, then "Add filter", and a field chosen, so the sheet shows its operator step. -->
<Story name="The sheet open" exportName="SheetOpen" play={playSheetOpen} parameters={showBarCode({ query: NARROW_QUERY, inlineSize: PHONE_SIZE })}>
  {#snippet template(args)}<BarMachines {...args} query={NARROW_QUERY} inlineSize={PHONE_SIZE} />{/snippet}
</Story>

<!-- The action bar over the selection stands above the narrow bar, and neither pushes the page wider than the frame. -->
<Story name="Rows selected" exportName="RowsSelected" play={playRowsSelected} parameters={showBarCode({ query: NARROW_QUERY, inlineSize: PHONE_SIZE, prepare: `provider.store.selection.add(["bm-01", "bm-02"]);`, above: actionBarCode, selectable: true })}>
  {#snippet template(args)}<BarMachines {...args} query={NARROW_QUERY} inlineSize={PHONE_SIZE} selected={["bm-01", "bm-02"]} />{/snippet}
</Story>

<!-- What a server sends over an address, at 22.5rem. The summary button opens the sheet through its invoker command, with no script; inside, each chip's remove control and "Clear all" are links, and the footer's button submits the filters' GET form, which keeps the search. -->
<Story name="No JavaScript, with an address" exportName="NoJavaScriptHref" play={playNoJavaScriptHref} parameters={showBarCode({ request: `/machines?${NARROW_QUERY}&q=web`, inlineSize: "22.5rem", withTable: false })}>
  {#snippet template(args)}<ServerDrawing page={ServedBar} props={{ ...args, href: `https://example.test/machines?${readFrameQuery(`${NARROW_QUERY}&q=web`)}` }} style="inline-size: 22.5rem" onfollow={followInFrame} />{/snippet}
</Story>
