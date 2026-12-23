import {
  createMemoryNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";
import { machineCollection } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useState, useSyncExternalStore } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import { withAppScope } from "../../../../../../storybook/decorators/index.js";
import type { MachineProviderConfig } from "../../../../../../storybook/machines/index.js";
import {
  showConsumerCode,
  useMachineProvider,
} from "../../../../../../storybook/machines/index.js";
import pickStoryWords from "../../../../../../storybook/pickStoryWords.js";
import type { StoryWords } from "../../../../../../storybook/types.js";
import DataViews from "../../../Provider.js";
import { createColumns } from "../../renderers/DataTable/index.js";
import { DataViewsTable } from "../../renderers/DataViewsTable/index.js";
import Component from "./DataViewsSearch.js";
import type { DataViewsSearchProps } from "./types.js";

/** The part's props, and the words the story's root speaks. */
type StoryArgs = DataViewsSearchProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/Search",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
  args: {
    label: "Search machines",
  },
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

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "owner", header: "Owner" },
  ],
});`;

const composition = `<DataViews provider={provider}>
  <DataViewsSearch label="Search machines" />
  <DataViewsTable provider={provider} columns={columns} label="Machines" />
</DataViews>`;

const parts = ["DataViewsTable", "DataViews", "createColumns"];

/** The query the location carries, shown the way an address bar would. */
function QueryInTheLocation({
  navigation,
}: {
  readonly navigation: NavigationAdapter;
}): ReactElement {
  const query = useSyncExternalStore(navigation.subscribe, () =>
    navigation.read().toString(),
  );
  return (
    <p>
      <output aria-label="Location">{`/machines?${query}`}</output>
    </p>
  );
}

/** A composed collection: a root, its search and its table, in its words. */
function SearchedMachines({
  options,
  navigation,
  messages,
  ...args
}: StoryArgs & {
  readonly options?: MachineProviderConfig | undefined;
  readonly navigation?: NavigationAdapter | undefined;
}): ReactElement {
  const provider = useMachineProvider({ ...options, navigation });
  const words = pickStoryWords({ messages });
  return (
    <DataViews provider={provider} {...words}>
      <Component {...args} />
      {navigation === undefined ? null : (
        <QueryInTheLocation navigation={navigation} />
      )}
      <DataViewsTable
        provider={provider}
        columns={columns}
        label="Machines"
        {...words}
      />
    </DataViews>
  );
}

const renderWith =
  (options?: MachineProviderConfig): NonNullable<Story["render"]> =>
  (args) => <SearchedMachines {...args} options={options} />;

/** The table's record rows: every row but the header's. */
const recordRows = (canvas: {
  getAllByRole: (role: string) => HTMLElement[];
}) => canvas.getAllByRole("row").length - 1;

/** The query the provider starts on: hosts and owners matching "ex:a". */
const searchingAna = "q=ex:a";

/**
 * Default: one labelled search input over the collection's search, which
 * this source reads across host names and owners. Nothing is applied, so
 * every machine shows.
 */
export const Default: Story = {
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    render: composition,
  }),
  render: renderWith(),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("searchbox", { name: "Search machines" });
    await expect(input).toHaveValue("");
    await waitFor(() => expect(recordRows(canvas)).toBe(12));
    // In memory there is nowhere to submit to, so no submit is drawn, and
    // every edit applies as it is typed.
    // By text: a hidden button has no accessible name to query by.
    await expect(
      canvas.queryByText("Search", { selector: "button" }),
    ).toBeNull();
    await userEvent.type(input, "birch");
    await waitFor(() => expect(recordRows(canvas)).toBe(1));
  },
};

/**
 * A search applied: the provider started on a query searching for `ex:a`,
 * and the input shows it. The input is the applied search, not a draft of
 * it — there is no second query to apply or keep in step.
 */
export const SearchApplied: Story = {
  name: "Search applied",
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    query: searchingAna,
    render: composition,
  }),
  render: renderWith({ query: searchingAna }),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("searchbox", { name: "Search machines" }),
    ).toHaveValue("ex:a");
    await waitFor(() => expect(recordRows(canvas)).toBe(1));
  },
};

/**
 * The search in the URL: with a location, every keystroke applies at once
 * and is written to the query string, each write replacing the entry rather
 * than pushing one — a memory location stands in for the browser's here, so
 * the writes show and the history stack does not — and Back restores the
 * applied search into the input, because the input shows the applied search
 * and nothing else.
 */
export const SearchInTheUrl: Story = {
  name: "Search in the URL",
  parameters: showConsumerCode({
    parts,
    core: ["createWindowNavigation"],
    imports: `import { machineCollection, machines } from "./machines.js";
import { platform } from "./router.js";`,
    declarations: columnsCode,
    navigation: "createWindowNavigation({ platform })",
    render: composition,
  }),
  render: function Render(args) {
    // A memory location stands in for the browser's here, so the story
    // never moves the page's own address.
    const [navigation] = useState(() => createMemoryNavigation());
    return <SearchedMachines {...args} navigation={navigation} />;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("searchbox", { name: "Search machines" });
    await userEvent.type(input, "elm");
    await waitFor(() =>
      expect(canvas.getByLabelText("Location")).toHaveTextContent(
        "/machines?q=elm&page=1&size=50",
      ),
    );
    await waitFor(() => expect(recordRows(canvas)).toBe(1));
  },
};
