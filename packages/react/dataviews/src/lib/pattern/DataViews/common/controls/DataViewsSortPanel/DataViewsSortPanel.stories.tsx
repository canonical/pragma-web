import { machineCollection } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  withAppScope,
  withMachineRoot,
} from "../../../../../../storybook/decorators/index.js";
import type { MachineProvider } from "../../../../../../storybook/machines/index.js";
import { showConsumerCode } from "../../../../../../storybook/machines/index.js";
import type { StoryWords } from "../../../../../../storybook/types.js";
import { DataViewsTable } from "../../../index.js";
import { createColumns } from "../../renderers/DataTable/index.js";
import Component from "./DataViewsSortPanel.js";
import type { DataViewsSortPanelProps } from "./types.js";

/** The part's props, and the words the story's root speaks. */
type StoryArgs = DataViewsSortPanelProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/SortPanel",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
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
 * Sort the story's provider by status, cores and host before it renders.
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
function SortedCollection({
  messages: _words,
  ...args
}: StoryArgs): ReactElement {
  return (
    <>
      <Component {...args} />
      <DataViewsTable columns={columns} label="Machines" />
    </>
  );
}

/**
 * Default: the reader's ordering as a list — status, then cores largest
 * first, then host — each term named by its field, with its direction.
 * Move a term up or down to change its precedence, or remove it; the
 * table's headers follow, and only the first term's heading reports the
 * sort. It is the path to an ordering of several terms that needs no Shift
 * key, and it is deliberately rough: its design comes later.
 */
export const Default: Story = {
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    declarations: columnsCode,
    prepare: `provider.store.query.setSort([
  { field: "status", direction: "asc" },
  { field: "cores", direction: "desc" },
  { field: "name", direction: "asc" },
]);`,
    render: `<DataViews provider={provider}>
  <DataViewsSortPanel />
  <DataViewsTable columns={columns} label="Machines" />
</DataViews>`,
  }),
  decorators: [withMachineRoot({ prepare: sortByThree })],
  render: (args) => <SortedCollection {...args} />,
  play: async ({ canvas }) => {
    const panel = canvas.getByRole("region", { name: "Sort" });
    const hostTerm = within(panel)
      .getAllByRole("listitem")
      .find((item) => item.textContent?.startsWith("Host"));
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
          .map((item) => item.firstChild?.textContent),
      ).toEqual(["Status, ascending", "Host, ascending", "Cores, descending"]),
    );
    await expect(
      canvas.getByRole("columnheader", { name: "Status" }),
    ).toHaveAttribute("aria-sort", "ascending");
  },
};

/**
 * Nothing stated: while the reader states no term, the panel says what
 * orders the rows — here nothing, since this source documents no order —
 * rather than showing an empty list.
 */
export const NothingStated: Story = {
  name: "Nothing stated",
  parameters: showConsumerCode({
    parts: ["DataViews"],
    render: `<DataViews provider={provider}>
  <DataViewsSortPanel />
</DataViews>`,
  }),
  decorators: [withMachineRoot()],
  render: (args) => <SortedCollection {...args} />,
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("Not sorted: the source documents no order."),
    ).toBeInTheDocument();
  },
};
