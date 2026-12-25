<script lang="ts" module>
  import {
    answerBehind,
    createEmptySource,
    createFailingSource,
    createPendingSource,
  } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import { withAppScope } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import MachineCards from "../../../storybook/renderers/MachineCards.svelte";
  import showPrototypeCode from "../../../storybook/renderers/showPrototypeCode.js";
  import TableOrCards from "../../../storybook/renderers/TableOrCards.svelte";
  import createExampleHandlers from "../../../storybook/sources/createExampleHandlers.js";
  import createRestStorySource from "../../../storybook/sources/createRestStorySource.js";
  import readPaginationSummary from "../../../storybook/sources/readPaginationSummary.js";
  import type { StoryWords } from "../../../storybook/types.js";
  import DataViewsCards from "./DataViewsCards.svelte";

  /** The cards' own props, less the ones a story's collection supplies. */
  type StoryArgs = StoryWords & {
    label: string;
    title: string;
    selectable?: boolean;
  };

  /**
   * The cards draw the records of the page as a list of cards, each headed
   * and named by its title column. A prototype: no entry of the package
   * exports it, and its shape may change or it may be withdrawn.
   */
  const { Story } = defineMeta({
    title: "patterns/DataViews/Renderers/DataCards",
    tags: ["experimental"],
    // Each story supplies its own provider and columns, so the args are the
    // props a control can edit.
    component: DataViewsCards as unknown as Component<StoryArgs>,
    decorators: [withAppScope],
    argTypes: dropControls("provider", "columns", "getRowLabel", "status"),
    args: { label: "Machines", title: "name" },
    // The endpoint the REST backed story reaches, held by every story, since
    // the docs page draws them all together. Each answer waits a moment, so
    // the pending state is seen before it. The Storybook MSW addon installs
    // the handlers before a story is first drawn.
    parameters: { msw: { handlers: createExampleHandlers({ latency: 300 }) } },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const columns = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;

  const shoutedColumns = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});`;

  /** The cards over a provider of their own. */
  const cardsCode = `<DataViewsCards {provider} {columns} title="name" label="Machines" />`;

  /** The cards in one state of the application's own source, which a note names. */
  const showStateCode = (note: string) =>
    showPrototypeCode(["DataViewsCards"], {
      parts: [],
      columns,
      source: "machinesApi",
      declarations: `\n// ${note}`,
      markup: cardsCode,
    });

  const playDefault: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByRole("listitem", { name: "alder.example.com" }),
    ).toBeVisible();
  };

  const playSelectable: Play = async ({ canvas }) => {
    const alder = await canvas.findByRole("checkbox", {
      name: "Select alder.example.com",
    });
    await userEvent.click(alder);
    await expect(alder).toBeChecked();
    const all = canvas.getByRole<HTMLInputElement>("checkbox", {
      name: "Select all displayed machines",
    });
    await waitFor(() => expect(all.indeterminate).toBe(true));
  };

  const playCustomCell: Play = async ({ canvas }) => {
    const birch = await canvas.findByRole("listitem", {
      name: "birch.example.com",
    });
    await expect(within(birch).getByText("FAILED")).toBeVisible();
  };

  const playLoading: Play = async ({ canvas }) => {
    await expect(await canvas.findByText("Loading…")).toBeVisible();
  };

  const playFailed: Play = async ({ canvas }) => {
    await expect(await canvas.findByRole("status")).toHaveTextContent(
      "the machine inventory could not be reached",
    );
  };

  const playNoData: Play = async ({ canvas }) => {
    await expect(await canvas.findByRole("status")).toHaveTextContent(
      "There is nothing here yet.",
    );
  };

  const playFirstPage: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(readPaginationSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.getAllByRole("listitem")).toHaveLength(5);
  };

  const playRestBacked: Play = async (context) => {
    await answerBehind("rest");
    await playFirstPage(context);
  };

  const playTableOrCards: Play = async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("checkbox", { name: "Select alder.example.com" }),
    );
    const choice = canvas.getByRole("group", { name: "Show machines as" });
    await userEvent.click(
      within(choice).getByRole("button", { name: "Cards" }),
    );
    await expect(
      within(choice).getByRole("button", { name: "Cards" }),
    ).toHaveAttribute("aria-pressed", "true");
    const card = await canvas.findByRole("listitem", {
      name: "alder.example.com",
    });
    await expect(
      within(card).getByRole("checkbox", { name: "Select alder.example.com" }),
    ).toBeChecked();
  };
</script>

<!-- One card for each machine, headed and named by its host, with the other columns listed beneath it. The cards are a list, read in order. -->
<Story name="Default" play={playDefault} parameters={showPrototypeCode(["DataViewsCards"], { parts: [], columns, markup: cardsCode })}>
  {#snippet template(args)}<MachineCards {...args} />{/snippet}
</Story>

<!-- Each card carries a checkbox named for its host, and one above the cards selects every card on the page, or clears them. -->
<Story name="Selectable" args={{ selectable: true }} play={playSelectable} parameters={showPrototypeCode(["DataViewsCards"], { parts: [], columns, imports: 'import type { Machine } from "./machines.js";', declarations: "const nameMachine = (machine: Machine) => machine.name;", markup: `<DataViewsCards
  {provider}
  {columns}
  title="name"
  label="Machines"
  selectable
  getRowLabel={nameMachine}
/>` })}>
  {#snippet template(args)}<MachineCards {...args} />{/snippet}
</Story>

<!-- The status is drawn by the list's own Content, handed its typed value and record as a table's cell is, so one cell works in a table and on a card. -->
<Story name="Custom cell" exportName="CustomCell" play={playCustomCell} parameters={showPrototypeCode(["DataViewsCards"], { parts: [], columns: shoutedColumns, markup: `<DataViewsCards {provider} {columns} title="name" label="Machines">
  <columns.Content column="status">
    {#snippet cell({ value, record })}<span title={record.note}>{value.toUpperCase()}</span>{/snippet}
  </columns.Content>
</DataViewsCards>` })}>
  {#snippet template(args)}<MachineCards {...args} shouted />{/snippet}
</Story>

<!-- The source has not answered, so the cards say so and draw none. -->
<Story name="Loading" play={playLoading} parameters={showStateCode("Shown while the source has not answered its first request.")}>
  {#snippet template(args)}<MachineCards {...args} options={{ source: createPendingSource }} />{/snippet}
</Story>

<!-- The request failed, and the cards say why, politely. -->
<Story name="Failed" play={playFailed} parameters={showStateCode("Shown once the source has failed its first request.")}>
  {#snippet template(args)}<MachineCards {...args} options={{ source: createFailingSource }} />{/snippet}
</Story>

<!-- The collection is empty, which the cards say rather than draw nothing. -->
<Story name="No data" exportName="NoData" play={playNoData} parameters={showStateCode("Shown once the source has answered with no records.")}>
  {#snippet template(args)}<MachineCards {...args} options={{ source: createEmptySource }} />{/snippet}
</Story>

<!-- The cards show nothing of the ordering or the paging themselves. The sort panel orders them and the pagination bar pages them, both placed beside the cards in one root. -->
<Story name="Sorted and paged" exportName="SortedAndPaged" play={playFirstPage} parameters={showPrototypeCode(["DataViewsCards"], { parts: ["DataViews"], columns, query: "page=1&size=5", markup: `<DataViews {provider}>
  <DataViewsSortPanel />
  <DataViewsCards {columns} title="name" label="Machines" selectable />
  <DataViewsPagination sizes={[5, 10]} />
</DataViews>` })}>
  {#snippet template(args)}<MachineCards selectable {...args} beside="sort panel and pagination" options={{ query: "page=1&size=5" }} />{/snippet}
</Story>

<!-- One query, one page and one selection, shown as a table or as cards. A machine selected in the table is selected on its card, and the page stays where it was. Before scripts run the table, the first, is drawn alone. -->
<Story name="Table or cards" exportName="TableOrCards" play={playTableOrCards} parameters={showPrototypeCode(["DataViewsCards", "RendererSwitch"], { parts: ["DataViews"], columns, query: "page=1&size=5", markup: `{#snippet table()}<DataViewsTable {columns} label="Machines" selectable />{/snippet}

{#snippet cards()}<DataViewsCards {columns} title="name" label="Machines" selectable />{/snippet}

<DataViews {provider}>
  <RendererSwitch
    label="Show machines as"
    renderers={[
      { id: "table", label: "Table", content: table },
      { id: "cards", label: "Cards", content: cards },
    ]}
  />
  <DataViewsPagination sizes={[5, 10]} />
</DataViews>` })}>
  {#snippet template(args)}<TableOrCards {...args} options={{ query: "page=1&size=5" }} />{/snippet}
</Story>

<!-- The same cards over a REST endpoint reached through TanStack Query. The endpoint pages and counts; the cards draw the page it answers, and say that they are loading until it does. -->
<Story name="REST backed" exportName="RestBacked" play={playRestBacked} parameters={showPrototypeCode(["DataViewsCards"], { parts: ["DataViews"], columns, imports: '// The REST source, built as Documentation / Data sources / REST API shows.\nimport { source } from "./source.js";', source: "source", query: "page=1&size=5", markup: `<DataViews {provider}>
  <DataViewsCards {columns} title="name" label="Machines" />
  <DataViewsPagination sizes={[5, 10]} />
</DataViews>` })}>
  {#snippet template(args)}<MachineCards {...args} beside="pagination" options={{ source: () => createRestStorySource("live"), query: "page=1&size=5" }} />{/snippet}
</Story>
