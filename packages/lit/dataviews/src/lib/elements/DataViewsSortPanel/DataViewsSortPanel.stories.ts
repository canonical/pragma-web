import { machineCollection } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns } from "../../../index.js";
import {
  withAppScope,
  withMachineRoot,
} from "../../../storybook/decorators/index.js";
import {
  type MachineProvider,
  queryDeep,
  type StoryWords,
  showCode,
} from "../../../storybook/index.js";
import "../DataViewsTable/index.js";
import "./index.js";
import type { DataViewsSortPanelProps } from "./types.js";

/** The part's properties, and the words the story's root speaks. */
type StoryArgs = DataViewsSortPanelProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/SortPanel",
  tags: ["experimental"],
  component: "ds-data-views-sort-panel",
  decorators: [withAppScope],
  argTypes: {
    label: { control: "text" },
    messages: { control: false },
  },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`;

/**
 * Sort the story's provider by status, cores and host before it is drawn.
 *
 * @note Impure: sets the provider's ordering.
 */
const sortByThree = (provider: MachineProvider): void => {
  provider.store.query.setSort([
    { field: "status", direction: "asc" },
    { field: "cores", direction: "desc" },
    { field: "name", direction: "asc" },
  ]);
};

/** The panel beside the table it orders, inside the story's root. */
const renderSorted = ({ label }: StoryArgs): TemplateResult =>
  html`<ds-data-views-sort-panel
      label=${label ?? nothing}
    ></ds-data-views-sort-panel
    ><ds-data-views-table
      label="Machines"
      .columns=${columns}
    ></ds-data-views-table>`;

/**
 * Default: the reader's ordering as a list (status, then cores largest
 * first, then host), each term named by its field, with its direction.
 * Move a term up or down to change its precedence, or remove it; the
 * table's headers follow, and only the first term's heading reports the
 * sort. It is the path to an ordering of several terms that needs no Shift
 * key, and it is deliberately rough: its design comes later.
 */
export const Default: Story = {
  parameters: showCode({
    elements: ["DataViews", "DataViewsSortPanel", "DataViewsTable"],
    declarations: columnsCode,
    prepare: `provider.store.query.setSort([
  { field: "status", direction: "asc" },
  { field: "cores", direction: "desc" },
  { field: "name", direction: "asc" },
]);`,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-sort-panel></ds-data-views-sort-panel>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
</ds-data-views>`,
  }),
  decorators: [withMachineRoot({ prepare: sortByThree })],
  render: renderSorted,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const panel = canvas.getByRole("region", { name: "Sort" });
    const hostTerm = within(panel)
      .getAllByRole("listitem")
      .find((item) => item.textContent?.trim().startsWith("Host"));
    if (hostTerm === undefined) {
      throw new Error("no Host term listed");
    }
    await userEvent.click(
      within(hostTerm).getByRole("button", { name: "Move up" }),
    );
    await waitFor(() =>
      expect(
        within(panel)
          .getAllByRole("listitem")
          .map((item) => item.querySelector("span")?.textContent),
      ).toEqual(["Status, ascending", "Host, ascending", "Cores, descending"]),
    );
    await expect(
      canvas.getByRole("columnheader", { name: "Status" }),
    ).toHaveAttribute("aria-sort", "ascending");
  },
};

/**
 * Nothing stated: while the reader states no term, the panel says what
 * orders the rows (here nothing, since this source documents no order)
 * rather than showing an empty list.
 */
export const NothingStated: Story = {
  name: "Nothing stated",
  parameters: showCode({
    names: [],
    elements: ["DataViews", "DataViewsSortPanel"],
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-sort-panel></ds-data-views-sort-panel>
</ds-data-views>`,
  }),
  decorators: [withMachineRoot()],
  render: renderSorted,
  play: async ({ canvasElement }) => {
    await expect(
      await queryDeep(canvasElement).findByText(
        "Not sorted: the source documents no order.",
      ),
    ).toBeInTheDocument();
  },
};
