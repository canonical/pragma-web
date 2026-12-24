import {
  createEmptySource,
  createFailingSource,
  createPendingSource,
  type Machine,
  machineCollection,
  readHostName,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, type TemplateResult } from "lit";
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
} from "../../../storybook/index.js";
import "../DataViewsPagination/index.js";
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
  argTypes: {
    label: { control: "text" },
    titleColumn: { control: "text" },
    selectable: { control: "boolean" },
    messages: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "A prototype, experimental: no entry of the package exports `ds-data-views-cards`, and it may change or be withdrawn. A story imports it from its folder.",
      },
    },
  },
} satisfies Meta<StoryArgs>;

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
    render: `<ds-data-views-cards
  .provider=\${provider}
  .columns=\${columns}
  title-column="name"
  label="Machines"
></ds-data-views-cards>`,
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
const nameMachine = (machine: { name: string }) => machine.name;`,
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
    render: `<ds-data-views-cards
  .provider=\${provider}
  .columns=\${columns}
  title-column="name"
  label="Machines"
></ds-data-views-cards>`,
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
  render: renderOver({ source: createPendingSource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByText("Loading…")).toBeVisible();
  },
};

/** Failed: the request failed, and the cards say why, politely. */
export const Failed: Story = {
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
  render: renderOver({ source: createEmptySource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByRole("status")).toHaveTextContent(
      "There is nothing here yet.",
    );
  },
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
