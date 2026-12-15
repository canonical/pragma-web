import type { AnswerState } from "@canonical/dataviews-core";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { expect, waitFor, within } from "storybook/test";
import {
  withAppScope,
  withMachineRoot,
} from "../../../storybook/decorators/index.js";
import {
  type Machine,
  machineCollection,
  showConsumerCode,
} from "../../../storybook/machines/index.js";
import { useDataViewsValue } from "../../hooks/index.js";
import { createColumns } from "./common/renderers/DataTable/index.js";
import { useDataViews } from "./hooks/index.js";
import { DataViewsPagination, DataViewsTable } from "./index.js";
import Component from "./Provider.js";

const meta = {
  title: "patterns/DataViews",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
  argTypes: {
    provider: { control: false },
    messages: { control: false },
  },
} satisfies Meta<typeof Component>;

export default meta;
type Story = StoryObj<typeof Component>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
  ],
});`;

/**
 * The root on its own: one provider mounted for the parts inside it, here a
 * table and its pagination. Neither takes a provider; both read the root.
 */
export const Default: Story = {
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    imports: `import { machineCollection, machines } from "./machines.js";`,
    declarations: columnsCode,
    query: "page=1&size=5",
    render: `<DataViews provider={provider}>
  <DataViewsTable
    columns={columns}
    label="Machines"
    footer={<DataViewsPagination label="Machines pagination" />}
  />
</DataViews>`,
  }),
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  render: () => (
    <DataViewsTable
      columns={columns}
      label="Machines"
      footer={<DataViewsPagination label="Machines pagination" />}
    />
  ),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    // The header row and the five rows of the first page.
    await waitFor(() =>
      expect(within(table).getAllByRole("row")).toHaveLength(6),
    );
    await expect(
      canvas.getByRole("navigation", { name: "Machines pagination" }),
    ).toBeInTheDocument();
  },
};

/** How many rows an answer puts on the page. */
const countShown = (answer: AnswerState<Machine>): number =>
  answer.rows.entries.length;

/** A child of the application's own, reading the rows the root holds. */
function MachineCount(): ReactElement {
  const { store } = useDataViews(machineCollection);
  const shown = useDataViewsValue(store.answer.state, { select: countShown });
  return <p>{`${shown} machines on this page`}</p>;
}

/**
 * The application's own child: any component inside the root reads it
 * through `useDataViews`, here to count the rows on the page beside the
 * table that shows them.
 */
export const OwnChild: Story = {
  name: "Own child",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns", "useDataViews", "useDataViewsValue"],
    imports: `import { machineCollection, machines } from "./machines.js";`,
    declarations: `${columnsCode}

const countShown = (answer) => answer.rows.entries.length;

function MachineCount() {
  const { store } = useDataViews(machineCollection);
  const shown = useDataViewsValue(store.answer.state, { select: countShown });
  return <p>{\`\${shown} machines on this page\`}</p>;
}`,
    query: "page=1&size=5",
    render: `<DataViews provider={provider}>
  <MachineCount />
  <DataViewsTable columns={columns} label="Machines" />
</DataViews>`,
  }),
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  render: () => (
    <>
      <MachineCount />
      <DataViewsTable columns={columns} label="Machines" />
    </>
  ),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(
        within(table)
          .getAllByRole("row")
          .filter((row) => within(row).queryAllByRole("cell").length > 0),
      ).toHaveLength(5),
    );
    await expect(
      canvas.getByText("5 machines on this page"),
    ).toBeInTheDocument();
  },
};
