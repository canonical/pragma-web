<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import BarMachines from "../../../storybook/bar/BarMachines.svelte";
  import {
    exclusionCode,
    quickFiltersCode,
  } from "../../../storybook/bar/barCode.js";
  import countRows from "../../../storybook/bar/countRows.js";
  import followInFrame from "../../../storybook/bar/followInFrame.js";
  import readFrameQuery from "../../../storybook/bar/readFrameQuery.js";
  import ServedBar from "../../../storybook/bar/ServedBar.svelte";
  import showBarCode from "../../../storybook/bar/showBarCode.js";
  import type { BarStoryArgs } from "../../../storybook/bar/types.js";
  import { withAppScope } from "../../../storybook/decorators.js";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import DataViewsQueryBar from "./DataViewsQueryBar.svelte";

  /**
   * Quick filters stand beside the field: a field's values as words, or a
   * filter button opening a panel. The chips and the quick filters show one
   * query.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/QueryBar/Quick filters",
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

  const playQuickFilters: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(countRows(canvasElement)).toBe(50));
    await expect(canvas.getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(canvas.getByRole("button", { name: "pool" })).toHaveAttribute(
      "aria-haspopup",
      "dialog",
    );
  };

  const playExclusion: Play = async ({ canvasElement }) => {
    const trigger = await within(canvasElement).findByRole("button", {
      name: "status, none of 2",
    });
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
  };

  const playNoJavaScriptHref: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("link", { name: "ready" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("link", { name: "deployed" }),
    ).toHaveAttribute("aria-current", "true");
  };

  const playNoJavaScriptMemory: Play = async ({ canvasElement }) => {
    await expect(within(canvasElement).queryAllByRole("link")).toHaveLength(0);
    await expect(
      canvasElement.querySelector('.ds.filter-options [aria-current="true"]'),
    ).toHaveTextContent("deployed");
  };
</script>

<!-- The status as words, one at a time after "All"; the tags as words too, several at once; the pool, the memory and the owner each as a filter button opening its panel. Each word and each tick commits at once, a step of the frame's history. The pool's panel narrows its twelve pools with a search. -->
<Story name="Quick filters" exportName="QuickFilters" args={{ quickFilters: ["status", { field: "tags", arrangement: "words" }, "pool", "memory", "owner"] }} play={playQuickFilters} parameters={showBarCode({ core: ["createWindowNavigation"], navigation: "createWindowNavigation()", facets: ["status", "tags", "pool"], bar: quickFiltersCode, declarations: "// These machines' collection has a pool too: a choice of twelve." })}>
  {#snippet template(args)}<BarMachines {...args} withPools withHistory />{/snippet}
</Story>

<!-- A quick filter whose clause excludes: the trigger shows the exclusion mark before its count, and its name says "none of 2". -->
<Story name="Exclusion" args={{ quickFilters: [{ field: "status", arrangement: "button" }] }} play={playExclusion} parameters={showBarCode({ query: "status__isNone=broken&status__isNone=ready", bar: exclusionCode })}>
  {#snippet template(args)}<BarMachines {...args} query="status__isNone=broken&status__isNone=ready" />{/snippet}
</Story>

<!-- What a server sends over an address. Each status word is a link to the query with its condition set or removed; the tags' and the owner's panels are GET forms whose submit button keeps the search and every other clause. The frame's `query` parameter sets the address. -->
<Story name="No JavaScript, with an address" exportName="NoJavaScriptHref" args={{ quickFilters: ["status", "tags", "owner"] }} play={playNoJavaScriptHref} parameters={showBarCode({ request: "/machines?status=deployed&memory__gte=8192&q=web", bar: `<DataViewsQueryBar quickFilters={["status", "tags", "owner"]} />`, withTable: false })}>
  {#snippet template(args)}<ServerDrawing page={ServedBar} props={{ ...args, href: `https://example.test/machines?${readFrameQuery("status=deployed&memory__gte=8192&q=web")}` }} onfollow={followInFrame} />{/snippet}
</Story>

<!-- What a server sends where no address can say a query: the words are text, the current one still marked; the tags' popover still opens, and its controls, with no name, work once scripts run. -->
<Story name="No JavaScript, memory" exportName="NoJavaScriptMemory" args={{ quickFilters: ["status", "tags"] }} play={playNoJavaScriptMemory} parameters={showBarCode({ query: "status=deployed&q=web", bar: `<DataViewsQueryBar quickFilters={["status", "tags"]} />`, withTable: false })}>
  {#snippet template(args)}<ServerDrawing page={ServedBar} props={args} onfollow={followInFrame} />{/snippet}
</Story>
