import {
  answerBehind,
  createEmptySource,
  createFailingSource,
  createPendingSource,
  type Machine,
  machineCollection,
  readHostName,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns, type DeclaredColumns } from "../../../index.js";
import {
  withAppScope,
  withMachineRoot,
} from "../../../storybook/decorators/index.js";
import {
  queryDeep,
  type StoryProviderConfig,
  type StoryWords,
  showPrototypeCode,
  useStoryProvider,
  withoutControls,
  withoutRows,
} from "../../../storybook/index.js";
import {
  createExampleHandlers,
  createRestStorySource,
  readPaginationSummary,
} from "../../../storybook/machines/index.js";
import "../DataViewsPagination/index.js";
import "../DataViewsSortPanel/index.js";
import "../DataViewsTable/index.js";
import "../RendererSwitch/index.js";
import "./index.js";
import type { DataViewsCardsProps } from "./types.js";

/** The cards' own properties a story sets, and the words its root speaks. */
type StoryArgs = Pick<
  DataViewsCardsProps,
  "label" | "titleColumn" | "selectable"
> &
  StoryWords;

const meta = {
  title: "patterns/DataViews/Renderers/DataCards",
  tags: ["experimental"],
  component: "ds-data-views-cards",
  decorators: [withAppScope],
  args: {
    label: "Machines",
    titleColumn: "name",
  },
  // Each story supplies its own provider, columns and callbacks: they stay in the
  // reference, but none of them is a value a control can edit.
  argTypes: {
    label: { control: "text", type: { name: "string", required: true } },
    titleColumn: { control: "text", type: { name: "string", required: true } },
    selectable: { control: "boolean" },
    provider: { control: false },
    columns: {
      control: false,
      type: { name: "other", value: "DeclaredColumns", required: true },
    },
    getRowLabel: { control: false },
    renderStatus: { control: false },
    ...withoutControls("labels"),
    ...withoutRows("title-column"),
  },
  parameters: {
    // The endpoint the REST backed story reaches, held by every story, since
    // the docs page draws them all together. Each answer waits a moment, so
    // the pending state is seen before it. The Storybook MSW addon installs
    // the handlers before a story first renders.
    msw: { handlers: createExampleHandlers({ latency: 300 }) },
  },
} satisfies Meta<DataViewsCardsProps>;

export default meta;
type Story = StoryObj<StoryArgs>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;

/** The cards over a provider of their own, as a story's code draws them. */
const cardsCode = `<ds-data-views-cards
  .provider=\${provider}
  .columns=\${columns}
  title-column="name"
  label="Machines"
></ds-data-views-cards>`;

/** The code of the cards in one state of their source, which a note names. */
const showStateCode = (note: string): ReturnType<typeof showPrototypeCode> =>
  showPrototypeCode(["DataViewsCards"], {
    elements: [],
    declarations: `${columnsCode}

// ${note}`,
    render: cardsCode,
  });

/** The cards over a provider bound to the story's own source. */
const renderOver =
  (
    config?: StoryProviderConfig,
    list: DeclaredColumns<never> = columns,
  ): NonNullable<Story["render"]> =>
  (args) =>
    html`<ds-data-views-cards
      label=${args.label}
      title-column=${args.titleColumn}
      ?selectable=${args.selectable === true}
      .provider=${useStoryProvider(config)}
      .messages=${args.messages}
      .columns=${list}
      .getRowLabel=${readHostName}
    ></ds-data-views-cards>`;

/**
 * Default: one card per machine, headed and named by its host, with the
 * other columns listed beneath it. The cards are a list, read in order.
 */
export const Default: Story = {
  parameters: showPrototypeCode(["DataViewsCards"], {
    elements: [],
    declarations: columnsCode,
    render: cardsCode,
  }),
  render: renderOver(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByRole("listitem", { name: "alder.example.com" }),
    ).toBeVisible();
  },
};

/**
 * Selectable: each card carries a checkbox named for its host, and one above
 * the cards selects every card on the page, or clears them.
 */
export const Selectable: Story = {
  args: { selectable: true },
  parameters: showPrototypeCode(["DataViewsCards"], {
    elements: [],
    declarations: `${columnsCode}

// An element knows no record type: the parameter is annotated here.
const nameMachine = (machine: Machine) => machine.name;`,
    render: `<ds-data-views-cards
  .provider=\${provider}
  .columns=\${columns}
  .getRowLabel=\${nameMachine}
  title-column="name"
  label="Machines"
  selectable
></ds-data-views-cards>`,
  }),
  render: renderOver(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const alder = await canvas.findByRole("checkbox", {
      name: "Select alder.example.com",
    });
    await userEvent.click(alder);
    await expect(alder).toBeChecked();
    const all = canvas.getByRole<HTMLInputElement>("checkbox", {
      name: "Select all displayed machines",
    });
    await waitFor(() => expect(all.indeterminate).toBe(true));
  },
};

const customColumns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    {
      field: "status",
      header: "Status",
      // A status drawn by its own cell, handed its typed value and record.
      cell: ({ value, record }) =>
        html`<span title=${record.note}>${value.toUpperCase()}</span>`,
    },
    { field: "cores", header: "Cores" },
  ],
});

/**
 * A column's own cell: the status is drawn by a cell of its own, handed its
 * typed value and record, as a table hands them, so one cell works in a
 * table and on a card.
 */
export const CustomCell: Story = {
  name: "Custom cell",
  parameters: showPrototypeCode(["DataViewsCards"], {
    elements: [],
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    {
      field: "status",
      header: "Status",
      cell: ({ value, record }) =>
        html\`<span title=\${record.note}>\${value.toUpperCase()}</span>\`,
    },
    { field: "cores", header: "Cores" },
  ],
});`,
    render: cardsCode,
  }),
  render: renderOver(undefined, customColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const birch = await canvas.findByRole("listitem", {
      name: "birch.example.com",
    });
    await expect(within(birch).getByText("FAILED")).toBeVisible();
  },
};

/** Loading: the source has not answered, so the cards say so and draw none. */
export const Loading: Story = {
  parameters: showStateCode(
    "Shown while the source has not answered its first request.",
  ),
  render: renderOver({ source: createPendingSource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByText("Loading…")).toBeVisible();
  },
};

/** Failed: the request failed, and the cards say why, politely. */
export const Failed: Story = {
  parameters: showStateCode(
    "Shown once the source has failed its first request.",
  ),
  render: renderOver({ source: createFailingSource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByRole("status")).toHaveTextContent(
      "the machine inventory could not be reached",
    );
  },
};

/** No data: the collection is empty, which the cards say rather than draw nothing. */
export const NoData: Story = {
  name: "No data",
  parameters: showStateCode(
    "Shown once the source has answered with no records.",
  ),
  render: renderOver({ source: createEmptySource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByRole("status")).toHaveTextContent(
      "There is nothing here yet.",
    );
  },
};

/**
 * The cards inside the story's root, before its pagination, and after the
 * sort panel, and with a checkbox each, where the story orders them.
 */
const renderBesidePagination =
  (sorted = false): NonNullable<Story["render"]> =>
  ({ label, titleColumn }) =>
    html`${sorted ? html`<ds-data-views-sort-panel></ds-data-views-sort-panel>` : nothing}<ds-data-views-cards
        label=${label}
        title-column=${titleColumn}
        ?selectable=${sorted}
        .columns=${columns}
        .getRowLabel=${readHostName}
      ></ds-data-views-cards
      ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination>`;

/** The first page of five machines, counted by the pagination and drawn as cards. */
const playFirstPage: NonNullable<Story["play"]> = async ({ canvasElement }) => {
  const canvas = queryDeep(canvasElement);
  await waitFor(() =>
    expect(readPaginationSummary(canvas)).toHaveTextContent(
      "Showing 1–5 out of 12 machines",
    ),
  );
  await expect(canvas.getAllByRole("listitem")).toHaveLength(5);
};

/**
 * Sorted and paged: the cards show nothing of the ordering or the paging
 * themselves. The sort panel orders them and the pagination bar pages them,
 * both placed beside the cards in one root.
 */
export const SortedAndPaged: Story = {
  name: "Sorted and paged",
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  parameters: showPrototypeCode(["DataViewsCards"], {
    elements: ["DataViews", "DataViewsPagination", "DataViewsSortPanel"],
    declarations: columnsCode,
    query: "page=1&size=5",
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-sort-panel></ds-data-views-sort-panel>
  <ds-data-views-cards
    .columns=\${columns}
    title-column="name"
    label="Machines"
    selectable
  ></ds-data-views-cards>
  <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
</ds-data-views>`,
  }),
  render: renderBesidePagination(true),
  play: playFirstPage,
};

const nameMachine = (machine: Machine): string => machine.name;

/** A table and cards over the story's root, through the renderer switch. */
const renderTableOrCards = ({ label }: StoryArgs): TemplateResult =>
  html`<ds-renderer-switch
      label="Show machines as"
      .renderers=${[
        {
          id: "table",
          label: "Table",
          content: html`<ds-data-views-table
            label=${label}
            selectable
            .columns=${columns}
            .getRowLabel=${nameMachine}
          ></ds-data-views-table>`,
        },
        {
          id: "cards",
          label: "Cards",
          content: html`<ds-data-views-cards
            label=${label}
            title-column="name"
            selectable
            .columns=${columns}
            .getRowLabel=${nameMachine}
          ></ds-data-views-cards>`,
        },
      ]}
    ></ds-renderer-switch
    ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination>`;

/**
 * Table or cards: one query, one page and one selection, shown as a table or
 * as cards. A machine selected in the table is selected on its card, and the
 * page stays where it was. Before scripts run the table, the first renderer,
 * is drawn alone.
 */
export const TableOrCards: Story = {
  name: "Table or cards",
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  parameters: showPrototypeCode(["DataViewsCards", "RendererSwitch"], {
    elements: ["DataViews", "DataViewsPagination", "DataViewsTable"],
    declarations: `${columnsCode}

const renderers = [
  {
    id: "table",
    label: "Table",
    content: html\`<ds-data-views-table
      .columns=\${columns}
      label="Machines"
      selectable
    ></ds-data-views-table>\`,
  },
  {
    id: "cards",
    label: "Cards",
    content: html\`<ds-data-views-cards
      .columns=\${columns}
      title-column="name"
      label="Machines"
      selectable
    ></ds-data-views-cards>\`,
  },
];`,
    query: "page=1&size=5",
    render: `<ds-data-views .provider=\${provider}>
  <ds-renderer-switch label="Show machines as" .renderers=\${renderers}></ds-renderer-switch>
  <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
</ds-data-views>`,
  }),
  render: renderTableOrCards,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
  },
};

/**
 * REST backed: the same cards over a REST endpoint reached through TanStack
 * Query. The endpoint pages and counts; the cards draw the page it answers,
 * and say they are loading until it does.
 */
export const RestBacked: Story = {
  name: "REST backed",
  parameters: showPrototypeCode(["DataViewsCards"], {
    imports: [
      "// The REST source, built as Documentation / Data sources / REST API shows.",
      'import { source } from "./source.js";',
    ],
    elements: ["DataViews", "DataViewsPagination"],
    declarations: columnsCode,
    provider: "source,",
    query: "page=1&size=5",
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-cards
    .columns=\${columns}
    title-column="name"
    label="Machines"
  ></ds-data-views-cards>
  <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
</ds-data-views>`,
  }),
  decorators: [
    withMachineRoot({
      source: () => createRestStorySource("live"),
      query: "page=1&size=5",
    }),
  ],
  render: renderBesidePagination(),
  play: async (context) => {
    await answerBehind("rest");
    await playFirstPage(context);
  },
};
