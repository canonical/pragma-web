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

  /**
   * The pagination bar lets users move between pages of records: the page
   * size, which rows are on screen out of how many, and the way to every
   * page the collection can reach.
   */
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

  const code = showConsumerCode({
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
  });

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

<!-- Twelve machines, five to a page: the summary counts the rows on screen out of the total, the page select offers the three pages, and there is nothing before the first page to go to. -->
<Story name="First page" exportName="FirstPage" play={playFirstPage} parameters={code}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage }} pagination />{/snippet}
</Story>

<!-- A page with pages on both sides: every way is open. -->
<Story name="Middle page" exportName="MiddlePage" play={playMiddlePage}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, prepare: goTo(2) }} pagination />{/snippet}
</Story>

<!-- The last page: there is nothing after it to go to. -->
<Story name="Last page" exportName="LastPage" play={playLastPage}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, prepare: goTo(3) }} pagination />{/snippet}
</Story>

<!-- Over an address, each way to a page is a real link, kept once scripts run: a plain click moves the page in place, and any other is the browser's. -->
<Story name="Real destinations" exportName="RealDestinations" play={playRealDestinations}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, navigation: createAddressedNavigation }} pagination />{/snippet}
</Story>

<!-- A source that cannot count: the summary says the rows on screen, no page count is shown, and there is no last page to go to. -->
<Story name="Without a count" exportName="WithoutACount" play={playWithoutACount}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, source: createUncountedSource }} pagination />{/snippet}
</Story>

<!-- Before the first answer the bar says nothing yet, and offers nowhere to go. -->
<Story name="Loading" play={playLoading}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: firstPage, source: createPendingSource }} pagination />{/snippet}
</Story>

<!-- In a frame that scrolls, the bar stays at the frame's bottom edge. -->
<Story name="Sticky in a scrolling frame" exportName="StickyInAScrollingFrame" decorators={[withScrollingFrame("16rem")]} play={playSticky}>
  {#snippet template({ label, ...args })}<MachinesTable {...args} paginationLabel={label} label="Machines" {columns} options={{ query: "page=1&size=25" }} pagination />{/snippet}
</Story>
