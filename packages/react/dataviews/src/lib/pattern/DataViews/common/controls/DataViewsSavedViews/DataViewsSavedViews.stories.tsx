import {
  createMemoryNavigation,
  type ViewDraft,
  type ViewStore,
} from "@canonical/dataviews-core";
import type { IndexedDBFactory } from "@canonical/dataviews-core/indexeddb";
import { machineCollection } from "@canonical/dataviews-core/testing";
import { Button } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, type ReactNode, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { withAppScope } from "../../../../../../storybook/decorators/index.js";
import type { MachineProvider } from "../../../../../../storybook/machines/index.js";
import {
  QueryInTheLocation,
  showConsumerCode,
  useMachineProvider,
  useStoryViewStore,
} from "../../../../../../storybook/machines/index.js";
import pickStoryWords from "../../../../../../storybook/pickStoryWords.js";
import type { StoryWords } from "../../../../../../storybook/types.js";
import { DataViewsFilters, DataViewsPagination } from "../../../index.js";
import DataViews from "../../../Provider.js";
import { createColumns } from "../../renderers/DataTable/index.js";
import { DataViewsTable } from "../../renderers/DataViewsTable/index.js";
import Component from "./DataViewsSavedViews.js";
import type { DataViewsSavedViewsProps } from "./types.js";

/** The part's props, and the words the story's root speaks. */
type StoryArgs = DataViewsSavedViewsProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/SavedViews",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", resizable: true, hideable: false },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", resizable: true, hideable: false },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;

const composition = `<DataViews provider={provider}>
  <DataViewsSavedViews />
  <DataViewsFilters />
  <DataViewsTable
    id="machines"
    provider={provider}
    columns={columns}
    label="Machines"
  />
  <DataViewsPagination sizes={[5, 10, 25]} />
</DataViews>`;

const failedMachines: ViewDraft = {
  id: "failed-machines",
  name: "Failed machines",
  query: "status=failed",
  presentation: {},
};

/** The store's scope as every story's consumer code declares it. */
const parameters = showConsumerCode({
  parts: ["DataViewsTable", "DataViews", "createColumns"],
  declarations: columnsCode,
  query: "page=1&size=5",
  store: true,
  render: composition,
});

/**
 * The root, its saved-views control and the parts the views act on, the
 * control taking the story's args and the root its words.
 */
function Collection({
  provider,
  children,
  messages,
  ...args
}: StoryArgs & {
  readonly provider: MachineProvider;
  readonly children?: ReactNode | undefined;
}): ReactElement {
  const words = pickStoryWords({ messages });
  return (
    <DataViews provider={provider} {...words}>
      <Component {...args} />
      <DataViewsFilters />
      {children}
      <DataViewsTable
        id="machines"
        provider={provider}
        columns={columns}
        label="Machines"
        {...words}
      />
      <DataViewsPagination sizes={[5, 10, 25]} />
    </DataViews>
  );
}

/** The machines over a story's own saved-view store, seeded as given. */
function SavedMachines({
  seed,
  indexedDB,
  ...args
}: StoryArgs & {
  readonly seed?: readonly ViewDraft[] | undefined;
  readonly indexedDB?: IndexedDBFactory | undefined;
}): ReactElement {
  const { store } = useStoryViewStore({ seed, indexedDB });
  const provider = useMachineProvider({
    query: "page=1&size=5",
    views: store,
    persistor: store,
  });
  return <Collection {...args} provider={provider} />;
}

type Canvas = ReturnType<typeof within>;

const getViews = (canvas: Canvas) =>
  within(canvas.getByRole("group", { name: "Saved views" }));

/** The saved-views control's command status. */
const queryOutcome = (canvas: Canvas): HTMLElement | null =>
  canvas
    .getByRole("group", { name: "Saved views" })
    .querySelector('.status[role="status"]');

/** The pagination bar's summary. */
const getSummary = (canvas: Canvas): HTMLElement =>
  within(canvas.getByRole("navigation", { name: "Pagination" })).getByRole(
    "status",
  );

/** Open a view by name, once the store has listed it. */
const open = async (canvas: Canvas, name: string): Promise<void> => {
  const select = getViews(canvas).getByRole("combobox", { name: "View" });
  await within(select).findByRole("option", { name });
  await userEvent.selectOptions(select, name);
  await waitFor(() =>
    expect(queryOutcome(canvas)).toHaveTextContent(`Opened "${name}".`),
  );
};

/**
 * Saved views: choosing a view applies its query — the filters, the table
 * and the pagination bar all follow it.
 */
export const SavedViews: Story = {
  name: "Saved views",
  parameters,
  render: (args) => <SavedMachines {...args} seed={[failedMachines]} />,
  play: async ({ canvas }) => {
    await open(canvas, "Failed machines");
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
  },
};

/**
 * Saving as a new view: a name another view already has is refused beside
 * the input, before anything is written. A name that is free saves the live
 * query under it and opens the new view.
 */
export const SaveAsANewView: Story = {
  name: "Save as a new view",
  parameters,
  render: (args) => <SavedMachines {...args} seed={[failedMachines]} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "running" }));
    await waitFor(() =>
      expect(
        getViews(canvas).getByRole("button", { name: "Save as…" }),
      ).toBeEnabled(),
    );
    await userEvent.click(
      getViews(canvas).getByRole("button", { name: "Save as…" }),
    );
    const name = getViews(canvas).getByRole("textbox", { name: "Name" });
    await userEvent.type(name, "failed machines{Enter}");
    await waitFor(() =>
      expect(name).toHaveAccessibleDescription(
        'A view named "Failed machines" already exists.',
      ),
    );
    // The refusal is the input's own validity, as the browser reports it.
    await expect(name).toBeInvalid();
    await expect(name).toHaveProperty(
      "validationMessage",
      'A view named "Failed machines" already exists.',
    );
  },
};

/**
 * Change a view as another tab would, from beside the collection. The button
 * is busy until the change is stored.
 */
function AnotherTab({
  openAnotherTab,
}: {
  readonly openAnotherTab: () => ViewStore;
}): ReactElement {
  const [other] = useState(openAnotherTab);
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      importance="secondary"
      aria-busy={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const found = await other.get(failedMachines.id);
          if (found.status === "found") {
            await other.update(found.view, { query: "status=pending" });
          }
        } finally {
          setBusy(false);
        }
      }}
    >
      Change it in another tab
    </Button>
  );
}

/**
 * Two tabs editing one view: the other tab saved the view first, so saving
 * here conflicts rather than overwriting it. The stored view is now the open
 * one: Overwrite saves this tab's query over it, and Discard changes applies
 * the stored query.
 */
export const AConflictBetweenTabs: Story = {
  name: "A conflict between tabs",
  parameters,
  render: function RenderAConflictBetweenTabs(args) {
    const { store, openAnotherTab } = useStoryViewStore({
      seed: [failedMachines],
    });
    const provider = useMachineProvider({
      query: "page=1&size=5",
      views: store,
      persistor: store,
    });
    return (
      <Collection provider={provider} {...args}>
        <AnotherTab openAnotherTab={openAnotherTab} />
      </Collection>
    );
  },
  play: async ({ canvas }) => {
    await open(canvas, "Failed machines");
    const change = canvas.getByRole("button", {
      name: "Change it in another tab",
    });
    await userEvent.click(change);
    await waitFor(() => expect(change).toHaveAttribute("aria-busy", "false"));
    await userEvent.click(canvas.getByRole("checkbox", { name: "running" }));
    await userEvent.click(
      getViews(canvas).getByRole("button", { name: "Save" }),
    );
    await waitFor(() =>
      expect(queryOutcome(canvas)).toHaveTextContent(
        'Not saved: "Failed machines" was changed elsewhere.',
      ),
    );
    await expect(
      getViews(canvas).getByRole("button", { name: "Overwrite" }),
    ).toBeEnabled();
    await expect(
      getViews(canvas).getByRole("button", { name: "Discard changes" }),
    ).toBeEnabled();
  },
};

/**
 * Deleting a view asks first, naming it, with the focus on Cancel so a stray
 * Enter deletes nothing. Once deleted, the view goes and its query stays.
 */
export const DeletingAView: Story = {
  name: "Deleting a view",
  parameters,
  render: (args) => <SavedMachines {...args} seed={[failedMachines]} />,
  play: async ({ canvas }) => {
    await open(canvas, "Failed machines");
    await userEvent.click(
      getViews(canvas).getByRole("button", { name: "Delete…" }),
    );
    const confirm = getViews(canvas).getByRole("dialog", {
      name: 'Delete "Failed machines"? This cannot be undone.',
    });
    await expect(
      within(confirm).getByRole("button", { name: "Cancel" }),
    ).toHaveFocus();
  },
};

/** A view saved with its own arrangement: a width, an order and a hidden column. */
const wideHosts: ViewDraft = {
  id: "wide-hosts",
  name: "Wide hosts",
  query: "",
  presentation: {
    "table.machines.width.name": 320,
    "table.machines.order": ["owner", "name", "status", "cores"],
    "table.machines.hidden": ["cores"],
  },
};

/**
 * A view's arrangement: this view was saved with the Host column 320 pixels
 * wide, the Owner column first and the Cores column hidden, so opening it
 * sets that arrangement over the one the columns declare.
 */
export const AViewsArrangement: Story = {
  name: "A view's arrangement",
  parameters,
  render: (args) => <SavedMachines {...args} seed={[wideHosts]} />,
  play: async ({ canvas }) => {
    await open(canvas, "Wide hosts");
    await waitFor(() =>
      expect(
        Math.round(
          canvas
            .getByRole("columnheader", { name: /Host/ })
            .getBoundingClientRect().width,
        ),
      ).toBe(320),
    );
    // Each heading is named by its label alone, not its column menu's.
    const headers = canvas.getAllByRole("columnheader");
    await expect(headers).toHaveLength(3);
    for (const [index, header] of ["Owner", "Host", "Status"].entries()) {
      await expect(headers.at(index)).toHaveAccessibleName(header);
    }
  },
};

/** Storage the browser refuses, as a private window or a site setting can. */
const refusedStorage: IndexedDBFactory = {
  open() {
    throw new DOMException(
      "the browser refused storage for this site",
      "SecurityError",
    );
  },
};

/**
 * Storage the browser refuses: the control says views are unavailable and
 * why, with a way to try again. The query, the filters and the table work as
 * before; nothing is kept in memory and passed off as saved.
 */
export const StorageUnavailable: Story = {
  name: "Storage unavailable",
  parameters,
  render: (args) => <SavedMachines {...args} indexedDB={refusedStorage} />,
  play: async ({ canvas }) => {
    await getViews(canvas).findByText(
      "Saved views are unavailable: view storage is unavailable: the browser refused storage for this site.",
    );
    await expect(
      getViews(canvas).getByRole("button", { name: "Try again" }),
    ).toBeEnabled();
    await expect(
      getViews(canvas).getByRole("combobox", { name: "View" }),
    ).toBeDisabled();
  },
};

/**
 * The query in the URL: opening a view applies its query, and the provider
 * writes that query to its location like any other edit. The query travels
 * in the link; the view itself stays in this browser.
 */
export const WithTheQueryInTheUrl: Story = {
  name: "With the query in the URL",
  parameters: showConsumerCode({
    parts: ["DataViewsTable", "DataViews", "createColumns"],
    core: ["createWindowNavigation"],
    imports: `import { machineCollection, machines } from "./machines.js";
import { platform } from "./router.js";`,
    declarations: columnsCode,
    // The router's platform surface: anything with getLocation, navigate
    // and subscribe. Opening a view writes its query there, with
    // `view=<id>` beside it.
    navigation: "createWindowNavigation({ platform })",
    query: "page=1&size=5",
    store: true,
    render: composition,
  }),
  render: function RenderWithTheQueryInTheUrl(args) {
    // A memory location stands in for the browser's here, so the story
    // never moves the page's own address.
    const [navigation] = useState(() => createMemoryNavigation());
    const { store } = useStoryViewStore({ seed: [failedMachines] });
    const provider = useMachineProvider({
      query: "page=1&size=5",
      views: store,
      persistor: store,
      navigation,
    });
    return (
      <Collection provider={provider} {...args}>
        <QueryInTheLocation navigation={navigation} />
      </Collection>
    );
  },
  play: async ({ canvas }) => {
    await open(canvas, "Failed machines");
    await waitFor(() =>
      expect(canvas.getByLabelText("Location")).toHaveTextContent(
        "/machines?view=failed-machines&status=failed&page=1&size=5",
      ),
    );
  },
};
