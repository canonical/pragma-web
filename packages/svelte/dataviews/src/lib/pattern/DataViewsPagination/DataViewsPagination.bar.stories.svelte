<script lang="ts" module>
  import {
    createAddressedNavigation,
    createPendingSource,
    createUncountedSource,
    machineCollection,
  } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import {
    withAppScope,
    withScrollingFrame,
  } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import getHiddenButton from "../../../storybook/getHiddenButton.js";
  import MachinesTable from "../../../storybook/MachinesTable.svelte";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type {
    MachineProvider,
    StoryWords,
  } from "../../../storybook/types.js";
  import { createColumns } from "../../columns/index.js";
  import DataViewsPagination from "./DataViewsPagination.svelte";

  /** The part's own args: each story builds the provider it gives. */
  type StoryArgs = StoryWords & {
    label?: string;
    sizes?: readonly number[];
  };

  const { Story } = defineMeta({
    title: "subcomponents/PaginationBar",
    tags: ["experimental"],
    component: DataViewsPagination as unknown as Component<StoryArgs>,
    decorators: [withAppScope],
    argTypes: dropControls("provider"),
    args: { sizes: [5, 10, 25] },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;
  /** The canvas a story's play function queries. */
  type StoryCanvas = Parameters<Play>[0]["canvas"];

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "region", header: "Region" },
      { field: "owner", header: "Owner" },
    ],
  });

  /** The table and its bar, over a provider that starts on the first page. */
  const page = {
    parts: ["DataViewsTable", "DataViewsPagination", "createColumns"],
    columns: `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "owner", header: "Owner" },
  ],
});`,
    query: "page=1&size=5",
    markup: `<DataViewsTable {provider} {columns} label="Machines" />
<DataViewsPagination {provider} sizes={[5, 10, 25]} />`,
  };

  /** Five machines to a page, from the first. */
  const firstPage = "page=1&size=5";

  const goTo =
    (page: number) =>
    (provider: MachineProvider): void => {
      provider.store.query.navigateWindow({ page });
    };

  /** Assert which of the bar's buttons may be pressed, first to last. */
  const expectAvailable = async (
    canvas: StoryCanvas,
    available: readonly boolean[],
  ): Promise<void> => {
    const names = ["First page", "Previous page", "Next page", "Last page"];
    for (const [at, name] of names.entries()) {
      const button = canvas.getByRole("button", { name });
      await (available.at(at)
        ? expect(button).toBeEnabled()
        : expect(button).toBeDisabled());
    }
  };

  const playFirstPage: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.getByText("of 3 pages")).toBeInTheDocument();
    await expectAvailable(canvas, [false, false, true, true]);
  };

  const playMiddlePage: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 6–10 out of 12 machines",
      ),
    );
    await expectAvailable(canvas, [true, true, true, true]);
  };

  const playLastPage: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 11–12 out of 12 machines",
      ),
    );
    await expectAvailable(canvas, [true, true, false, false]);
  };

  const playRealDestinations: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    const next = canvas.getByRole("link", { name: "Next page" });
    await expect(next).toHaveAttribute("href", "/machines?page=2&size=5");
    await expect(
      canvas.getByRole("link", { name: "Last page" }),
    ).toHaveAttribute("href", "/machines?page=3&size=5");
    // The forms' own submit is for a page without scripts.
    await expect(getHiddenButton(canvas, "Go to page")).not.toBeVisible();
    await userEvent.click(next);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 6–10 out of 12 machines",
      ),
    );
    await expect(
      canvas.getByRole("link", { name: "Previous page" }),
    ).toHaveAttribute("href", "/machines?page=1&size=5");
  };

  const playWithoutACount: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 machines",
      ),
    );
    await expect(canvas.queryByText(/^of /)).toBeNull();
    await expectAvailable(canvas, [false, false, true, false]);
  };

  const playLoading: Play = async ({ canvas }) => {
    await expect(await canvas.findByText("Loading…")).toBeInTheDocument();
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
    await expect(
      canvas
        .getAllByRole("option", { name: "1" })
        .map((option) => option.closest("select")?.getAttribute("aria-label")),
    ).toContain("Page");
    await expect(
      canvas.getByRole("combobox", { name: "Page" }).querySelectorAll("option"),
    ).toHaveLength(1);
    await expectAvailable(canvas, [false, false, false, false]);
  };

  const playSticky: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–12 out of 12 machines",
      ),
    );
    const bar = canvas.getByRole("navigation", { name: "Pagination" });
    const frame = bar.parentElement;
    if (frame === null) throw new Error("expected the scrolling frame");
    await expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight);
    await expect(
      Math.abs(
        bar.getBoundingClientRect().bottom -
          frame.getBoundingClientRect().bottom,
      ),
    ).toBeLessThanOrEqual(1);
  };
</script>

<!-- Twelve machines, five to a page. The summary counts the rows on screen out of the filtered total, the page select offers the three pages that total makes, and there is nothing before the first page to go to. -->
<Story name="First page" exportName="FirstPage" play={playFirstPage} parameters={showConsumerCode(page)}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage }} pagination />{/snippet}
</Story>

<!-- A page with pages on both sides: every way is open. -->
<Story name="Middle page" exportName="MiddlePage" play={playMiddlePage} parameters={showConsumerCode({ ...page, prepare: "provider.store.query.navigateWindow({ page: 2 });" })}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, prepare: goTo(2) }} pagination />{/snippet}
</Story>

<!-- Two machines are left, and the summary says so. Nothing lies beyond the last page, so Next and Last are unavailable. -->
<Story name="Last page" exportName="LastPage" play={playLastPage} parameters={showConsumerCode({ ...page, prepare: "provider.store.query.navigateWindow({ page: 3 });" })}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, prepare: goTo(3) }} pagination />{/snippet}
</Story>

<!-- With the query in the URL, every page the bar can reach is a link the provider's encoder spelled, so paging works before any script runs and a page opens in a new tab like any other link. Once scripts run a plain click pages in place instead of navigating. The page size and the page select sit in GET forms whose submit controls are hidden once scripts run. A memory adapter that spells hrefs stands in for the browser's here, so the story never moves this page's own address. -->
<Story name="Real destinations" exportName="RealDestinations" play={playRealDestinations} parameters={showConsumerCode({ ...page, core: ["createWindowNavigation"], imports: 'import { platform } from "./router.js";', navigation: "createWindowNavigation({ platform })" })}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, navigation: createAddressedNavigation }} pagination />{/snippet}
</Story>

<!-- A source that pages without counting publishes no total, so the bar invents none. The summary counts only the rows on screen, no page total shows, and Last is unavailable. Next is offered while the page is full, which is the only evidence there may be another. -->
<Story name="Without a count" exportName="WithoutACount" play={playWithoutACount} parameters={showConsumerCode({ ...page, source: "machinesApi", declarations: `
// The source's capabilities declare every count "unknown": each page arrives
// with no total, as from a backend that pages without counting.` })}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, source: createUncountedSource }} pagination />{/snippet}
</Story>

<!-- The source has been asked and never answers. The bar claims no count and no total it does not have, and offers no page it cannot reach. -->
<Story name="Loading" play={playLoading} parameters={showConsumerCode({ ...page, source: "machinesApi", declarations: "\n// Shown while the source has not answered its first request." })}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, source: createPendingSource }} pagination />{/snippet}
</Story>

<!-- Every machine on one page, in a frame too short to show them all. The frame scrolls, and the bar stays at its bottom edge over the rows passing beneath it. -->
<Story name="Sticky in a scrolling frame" exportName="StickyInAScrollingFrame" decorators={[withScrollingFrame("16rem")]} play={playSticky} parameters={showConsumerCode({ ...page, query: "page=1&size=25", markup: `<div style="max-height: 16rem; overflow: auto">
  ${page.markup.replaceAll("\n", "\n  ")}
</div>` })}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: "page=1&size=25" }} pagination />{/snippet}
</Story>
