import { createArraySource, type Source } from "@canonical/dataviews-core";
import type { SelectionState } from "@canonical/dataviews-core/bindings";
import {
  type Machine,
  machineCollection,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import { Button, type ButtonProps } from "@canonical/react-ds-global";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  withAppScope,
  withMachineRoot,
} from "../../../../../../storybook/decorators/index.js";
import { showConsumerCode } from "../../../../../../storybook/machines/index.js";
import type { StoryWords } from "../../../../../../storybook/types.js";
import { useDataViewsValue } from "../../../../../hooks/index.js";
import { useDataViews } from "../../../hooks/index.js";
import { DataViewsTable } from "../../../index.js";
import { createColumns } from "../../renderers/DataTable/index.js";
import DataViewsPagination from "../DataViewsPagination/DataViewsPagination.js";
import Component from "./DataViewsActionBar.js";
import type { DataViewsActionBarProps } from "./types.js";

/** The part's props, and the words the story's root speaks. */
type StoryArgs = DataViewsActionBarProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/ActionBar",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
  // Each story places its own actions and indicator, which no control can
  // edit.
  argTypes: {
    indicator: { control: false },
    children: { control: false },
  },
  // The deselect's Tooltip portals to the page, so docs preview each story
  // in its own frame.
  parameters: { docs: { story: { inline: false, iframeHeight: "360px" } } },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});

/**
 * A source that can archive and delete machines. Both actions take the
 * machines out of the collection, and every live request delivers again.
 */
const createManagedSource = (): Source<Machine> => {
  let remaining: readonly Machine[] = storyMachines;
  const overAnyRows = { targets: "explicit", limit: null } as const;
  const managed = createArraySource({
    rows: remaining,
    collection: machineCollection,
    actions: { archive: overAnyRows, delete: overAnyRows },
    runAction: async ({ targets }) => {
      const ids = targets.kind === "explicit" ? targets.ids : [];
      remaining = remaining.filter((row) => !ids.includes(row.id));
      managed.setRows(remaining);
      return ids.map((target) => ({
        target,
        status: "succeeded" as const,
      }));
    },
  });
  return managed;
};

/**
 * One action over the selection: pressed, it runs through the provider,
 * which captures the selection as its targets, calls the source's action
 * and removes the targets that succeed from the selection.
 */
function SelectionAction({
  action,
  ...button
}: Omit<ButtonProps, "onClick"> & {
  readonly action: string;
}): ReactElement {
  const { runAction } = useDataViews(machineCollection);
  return (
    <Button
      {...button}
      type="button"
      importance="tertiary"
      onClick={() => {
        // Targets left out: the action addresses the selection. A provider
        // given no actions runs none.
        void runAction?.({ action });
      }}
    />
  );
}

/**
 * Render the story inside a root over a source that can archive and delete
 * the machines, five to a page, with the given machines selected.
 */
const withManagedMachines = (select: readonly string[] = []): Decorator =>
  withMachineRoot({
    source: createManagedSource,
    query: "page=1&size=5",
    prepare: (built) => {
      built.store.selection.add(select);
    },
  });

/** The table, the action bar and the pagination bar, inside the story's root. */
function ManagedMachines({
  messages: _words,
  ...args
}: StoryArgs): ReactElement {
  return (
    <>
      <DataViewsTable
        columns={columns}
        label="Machines"
        selectable
        getRowLabel={(row) => row.name}
      />
      <DataViewsPagination sizes={[5, 10]} />
      <Component {...args}>
        <SelectionAction action="archive">Archive</SelectionAction>
        <SelectionAction
          action="delete"
          anticipation="destructive"
          icon="delete"
        >
          Delete
        </SelectionAction>
      </Component>
    </>
  );
}

const selectionActionCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});

// Pressed, it runs through the provider, which captures the selection as
// its targets, runs the source's action and removes the ones that succeed.
function SelectionAction({
  action,
  ...button
}: Omit<ButtonProps, "onClick"> & { action: string }) {
  const { runAction } = useDataViews(machineCollection);
  return (
    <Button
      {...button}
      type="button"
      importance="tertiary"
      onClick={() => {
        // Targets left out: the action addresses the selection. A provider
        // given no actions runs none.
        void runAction?.({ action });
      }}
    />
  );
}`;

/** A story's consumer code: the collection, its action bar and its actions. */
const spellActionsCode = ({
  prepare,
  indicator = "",
  declarations = "",
}: {
  readonly prepare?: string | undefined;
  readonly indicator?: string | undefined;
  readonly declarations?: string | undefined;
} = {}) =>
  showConsumerCode({
    parts: [
      "DataViewsTable",
      "DataViews",
      "createColumns",
      "useDataViews",
      ...(declarations === "" ? [] : ["useDataViewsValue"]),
    ],
    imports: `${declarations === "" ? "" : 'import type { SelectionState } from "@canonical/dataviews-core/bindings";\n'}import { Button, type ButtonProps } from "@canonical/react-ds-global";
import { archiveMachines, type Machine, machineCollection, machines } from "./machines.js";`,
    declarations: `${selectionActionCode}

const nameMachine = (machine: Machine) => machine.name;
${declarations}`,
    // Spelled relative to the `source:` line it follows, as the default is.
    source: `createArraySource({
  rows: machines,
  collection: machineCollection,
  // What each operation may address; nothing else can be run.
  actions: {
    archive: { targets: "explicit", limit: null },
    delete: { targets: "explicit", limit: null },
  },
  // Resolves with one outcome per target: { target, status }.
  runAction: ({ action, targets }) => archiveMachines(action, targets),
})`,
    query: "page=1&size=5",
    prepare,
    render: `<DataViews provider={provider}>
  <DataViewsTable
    provider={provider}
    columns={columns}
    label="Machines"
    selectable
    getRowLabel={nameMachine}
  />
  <DataViewsPagination sizes={[5, 10]} />
  <DataViewsActionBar${indicator}>
    <SelectionAction action="archive">Archive</SelectionAction>
    <SelectionAction action="delete" anticipation="destructive" icon="delete">
      Delete
    </SelectionAction>
  </DataViewsActionBar>
</DataViews>`,
  });

const selectTwo = `provider.store.selection.add(["m-02", "m-06"]);`;

/**
 * Nothing selected: the table and the pagination bar, and no action bar. It
 * appears with the first selection.
 */
export const NothingSelected: Story = {
  name: "Nothing selected",
  parameters: spellActionsCode(),
  decorators: [withManagedMachines()],
  render: (args) => <ManagedMachines {...args} />,
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.queryByRole("group")).toBeNull();
  },
};

/**
 * Two selected: the bar counts them, offers the actions placed in it — a
 * destructive one in the Button's destructive colour — and a deselect named
 * with what it clears. It renders on the design system's contrasted surface.
 */
export const TwoSelected: Story = {
  name: "Two selected",
  parameters: spellActionsCode({ prepare: selectTwo }),
  decorators: [withManagedMachines(["m-02", "m-06"])],
  render: (args) => <ManagedMachines {...args} />,
  play: async ({ canvas }) => {
    const bar = await canvas.findByRole("group", { name: "Selection actions" });
    await expect(bar).toHaveTextContent("2 machines selected");
    await expect(
      canvas.getByRole("button", { name: "Deselect 2 machines" }),
    ).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "Archive" })).toBeEnabled();
  },
};

/**
 * Selected across pages: birch is on this page and ironwood on the second.
 * The count is the whole selection, not the rows on screen.
 */
export const SelectedAcrossPages: Story = {
  name: "Selected across pages",
  parameters: spellActionsCode({
    prepare: `provider.store.selection.add(["m-02", "m-09"]);`,
  }),
  decorators: [withManagedMachines(["m-02", "m-09"])],
  render: (args) => <ManagedMachines {...args} />,
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("checkbox", { name: "Select birch.example.com" }),
    ).toBeChecked();
    await expect(
      canvas.getByRole("group", { name: "Selection actions" }),
    ).toHaveTextContent("2 machines selected");
  },
};

/** How many machines are selected. */
const countSelected = ({ ids }: SelectionState): number => ids.size;

/** A count that names what is selected, following the selection. */
function MachinesSelected(): ReactElement {
  const { store } = useDataViews(machineCollection);
  const count = useDataViewsValue(store.selection.state, {
    select: countSelected,
  });
  return (
    <span role="status" className="indicator">
      {`${count} ${count === 1 ? "machine" : "machines"} selected`}
    </span>
  );
}

const machinesSelectedCode = `

const countSelected = ({ ids }: SelectionState): number => ids.size;

// Follows the selection, and announces it as the default count does.
function MachinesSelected() {
  const { store } = useDataViews(machineCollection);
  const count = useDataViewsValue(store.selection.state, { select: countSelected });
  return (
    <span role="status" className="indicator">
      {\`\${count} \${count === 1 ? "machine" : "machines"} selected\`}
    </span>
  );
}`;

/**
 * A caller's indicator: a count that names what is selected. It reads the
 * selection itself, and announces it as the default count does. When the
 * persistent selection panel ships, its trigger takes this place.
 */
export const CustomIndicator: Story = {
  name: "Custom indicator",
  parameters: spellActionsCode({
    prepare: selectTwo,
    indicator: " indicator={<MachinesSelected />}",
    declarations: machinesSelectedCode,
  }),
  decorators: [withManagedMachines(["m-02", "m-06"])],
  render: (args) => (
    <ManagedMachines {...args} indicator={<MachinesSelected />} />
  ),
  play: async ({ canvas }) => {
    const bar = await canvas.findByRole("group", {
      name: "Selection actions",
    });
    await expect(within(bar).getByRole("status")).toHaveTextContent(
      "2 machines selected",
    );
  },
};

/**
 * Archived: two machines were selected and Archive was pressed. The source
 * archived both, they left the collection and the selection, and with nothing
 * left selected the bar went with them. Ten machines remain.
 */
export const Archived: Story = {
  parameters: spellActionsCode({ prepare: selectTwo }),
  decorators: [withManagedMachines(["m-02", "m-06"])],
  render: (args) => <ManagedMachines {...args} />,
  play: async ({ canvas }) => {
    const archive = await canvas.findByRole("button", { name: "Archive" });
    await userEvent.click(archive);
    await waitFor(() => expect(canvas.queryByRole("group")).toBeNull());
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 10 machines",
      ),
    );
  },
};
