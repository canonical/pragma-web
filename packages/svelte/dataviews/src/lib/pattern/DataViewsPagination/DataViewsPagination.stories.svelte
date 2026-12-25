<script lang="ts" module>
  import {
    createMemoryNavigation,
    createRequestNavigation,
  } from "@canonical/dataviews-core";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, waitFor } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import PagedMachines from "../../../storybook/PagedMachines.svelte";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type { StoryWords } from "../../../storybook/types.js";
  import DataViewsPagination from "./DataViewsPagination.svelte";

  /** The part's own args: the root gives the provider. */
  type StoryArgs = StoryWords & { sizes?: readonly number[] };

  const { Story } = defineMeta({
    title: "patterns/DataViews/Controls/Pagination",
    tags: ["experimental"],
    component: DataViewsPagination as unknown as Component<StoryArgs>,
    decorators: [withAppScope],
    argTypes: dropControls("provider"),
    args: { sizes: [5, 10, 25] },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  /** The table and the pagination in one root. */
  const page = {
    parts: ["DataViews"],
    columns: `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});`,
    markup: `<DataViews {provider}>
  <DataViewsTable {columns} label="Machines" />
  <DataViewsPagination sizes={[5, 10, 25]} />
</DataViews>`,
  };

  /** The failed machines alone, five to a page. */
  const onlyFailed = "status=failed&page=1&size=5";
  /** The second page of five, as an address or a memory holds it. */
  const pageTwo = "page=2&size=5";

  const playInAComposition: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.getByText("of 3 pages")).toBeInTheDocument();
  };

  const playAFilteredTotal: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    await expect(canvas.getByText("of 1 page")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Next page" }),
    ).toBeDisabled();
  };

  const playNoJavaScriptHref: Play = async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Next page" }),
    ).toHaveAttribute("href", "/machines?page=3&size=5");
    await expect(
      canvas.getByRole("combobox", { name: "Page" }),
    ).toHaveAttribute("name", "page");
  };

  const playNoJavaScriptMemory: Play = async ({ canvas }) => {
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
    const page = canvas.getByRole("combobox", { name: "Page" });
    await expect(page).toHaveValue("2");
    await expect(page).not.toHaveAttribute("name");
  };
</script>

<!-- The part pages the root's provider and speaks its words. It takes no provider of its own, as the table beside it takes none. -->
<Story name="In a composition" exportName="InAComposition" play={playInAComposition} parameters={showConsumerCode({ ...page, query: "page=1&size=5" })}>
  {#snippet template(args)}<PagedMachines {...args} options={{ query: "page=1&size=5" }} />{/snippet}
</Story>

<!-- The provider starts on a query keeping only failed machines, the source counts three, and the part offers the one page they fill. The total it shows is always the current query's. -->
<Story name="A filtered total" exportName="AFilteredTotal" play={playAFilteredTotal} parameters={showConsumerCode({ ...page, query: onlyFailed })}>
  {#snippet template(args)}<PagedMachines {...args} options={{ query: onlyFailed }} />{/snippet}
</Story>

<!-- What a server sends when it stands on the request. Each reachable page is a link, and the page size and the page sit in GET forms with their submits, so paging works before any script runs. -->
<Story name="No JavaScript, with an address" exportName="NoJavaScriptHref" play={playNoJavaScriptHref} parameters={showConsumerCode({ ...page, request: `/machines?${pageTwo}` })}>
  {#snippet template(args)}<ServerDrawing page={PagedMachines} props={{ ...args, options: { navigation: () => createRequestNavigation({ url: `https://example.test/machines?${pageTwo}` }) } }} />{/snippet}
</Story>

<!-- What a server sends where no address can say a page: nothing to lead to. The selects show the page and the size with no name and no submit, and the page buttons wait for scripts. -->
<Story name="No JavaScript, memory" exportName="NoJavaScriptMemory" play={playNoJavaScriptMemory} parameters={showConsumerCode({ ...page, query: pageTwo })}>
  {#snippet template(args)}<ServerDrawing page={PagedMachines} props={{ ...args, options: { navigation: () => createMemoryNavigation({ params: pageTwo }) } }} />{/snippet}
</Story>
