import {
  createMemoryNavigation,
  type NavigationAdapter,
  type ViewDraft,
  type ViewStore,
} from "@canonical/dataviews-core";
import type { IndexedDBFactory } from "@canonical/dataviews-core/indexeddb";
import { machineCollection } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { useMemo } from "storybook/preview-api";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns } from "../../../index.js";
import { withAppScope } from "../../../storybook/decorators/index.js";
import {
  queryDeep,
  readFocus,
  renderLocation,
  type StoryWords,
  showCode,
  useStoryProvider,
  useStoryViewStore,
} from "../../../storybook/index.js";
import "../DataViews/index.js";
import "../DataViewsFilters/index.js";
import "../DataViewsPagination/index.js";
import "../DataViewsTable/index.js";
import "./index.js";
import type { DataViewsSavedViewsProps } from "./types.js";

/** The part's properties, and the words the story's root speaks. */
type StoryArgs = DataViewsSavedViewsProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/SavedViews",
  tags: ["experimental"],
  component: "ds-data-views-saved-views",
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

/** The application's store, declared once beside the collection. */
const storeCode = `// One store per collection, for as long as the application runs. On a
// server \`globalThis.indexedDB\` is undefined and nothing reads it: the
// saved views say only that they need scripts.
const store = createIndexedDBViewStore({
  indexedDB: globalThis.indexedDB,
  database: "machines-views",
  collection: "machines",
  partition: null,
});`;

const DEFAULT_SOURCE = `source: createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["name", "owner"],
  }),`;

const composition = `<ds-data-views .provider=\${provider}>
  <ds-data-views-saved-views></ds-data-views-saved-views>
  <ds-data-views-filters></ds-data-views-filters>
  <ds-data-views-table
    id="machines"
    label="Machines"
    .columns=\${columns}
  ></ds-data-views-table>
  <ds-data-views-pagination .sizes=\${[5, 10, 25]}></ds-data-views-pagination>
</ds-data-views>`;

const ELEMENTS = [
  "DataViews",
  "DataViewsFilters",
  "DataViewsPagination",
  "DataViewsSavedViews",
  "DataViewsTable",
];

/** A story's consumer code: the store is the provider's views and persistor. */
const spellCode = ({
  navigation = false,
}: {
  readonly navigation?: boolean;
} = {}) =>
  showCode({
    core: navigation
      ? ["createSavedViews", "createWindowNavigation"]
      : ["createSavedViews"],
    imports: [
      'import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";',
      // The router's platform surface: anything with getLocation, navigate
      // and subscribe.
      ...(navigation ? ['import { platform } from "./router.js";'] : []),
    ],
    elements: ELEMENTS,
    declarations: `${columnsCode}\n\n${storeCode}`,
    provider: `${DEFAULT_SOURCE}${
      navigation ? "\n  navigation: createWindowNavigation({ platform })," : ""
    }
  views: createSavedViews(store),
  persistor: store,`,
    query: "page=1&size=5",
    render: composition,
  });

const parameters = spellCode();

const failedMachines: ViewDraft = {
  id: "failed-machines",
  name: "Failed machines",
  query: "status=failed",
  presentation: {},
};

/** How one story's machines and their store are set up. */
type Setup = {
  readonly seed?: readonly ViewDraft[];
  readonly indexedDB?: IndexedDBFactory;
  readonly navigation?: NavigationAdapter;
  /** What stands between the filters and the table. */
  readonly between?: (store: {
    readonly openAnotherTab: () => ViewStore;
  }) => TemplateResult;
};

/**
 * The root, its saved views and the parts the views act on, over a store of
 * the story's own, speaking `messages` when given.
 */
const renderSaved = (
  { label, messages }: StoryArgs,
  { seed, indexedDB, navigation, between }: Setup = {},
): TemplateResult => {
  const views = useStoryViewStore({ seed, indexedDB });
  const provider = useStoryProvider({
    query: "page=1&size=5",
    views: views.store,
    persistor: views.store,
    navigation,
  });
  return html`<ds-data-views .provider=${provider} .messages=${messages}
    ><ds-data-views-saved-views
      label=${label ?? nothing}
    ></ds-data-views-saved-views
    ><ds-data-views-filters></ds-data-views-filters>${between?.(views) ?? nothing}${
      navigation === undefined ? nothing : renderLocation(navigation)
    }<ds-data-views-table
      id="machines"
      label="Machines"
      .columns=${columns}
    ></ds-data-views-table
    ><ds-data-views-pagination .sizes=${[5, 10, 25]}></ds-data-views-pagination
  ></ds-data-views>`;
};

type Canvas = ReturnType<typeof queryDeep>;

/** The saved views' group, which holds every control and dialog of theirs. */
const getGroup = (canvas: Canvas): HTMLElement =>
  canvas.getByRole("group", { name: "Saved views" });

const getViews = (canvas: Canvas) => within(getGroup(canvas));

/** The saved views' command status. */
const queryOutcome = (canvas: Canvas): HTMLElement | null =>
  getGroup(canvas).querySelector('.status[role="status"]');

/** The pagination bar's summary. */
const getSummary = (canvas: Canvas): HTMLElement =>
  within(canvas.getByRole("navigation", { name: "Pagination" })).getByRole(
    "status",
  );

/** Open a view by name, once the store has listed it. */
const open = async (canvas: Canvas, name: string): Promise<void> => {
  const select = await waitFor(() =>
    getViews(canvas).getByRole("combobox", { name: "View" }),
  );
  // By the option itself: its markup holds more than its words.
  await userEvent.selectOptions(
    select,
    await within(select).findByRole("option", { name }),
  );
  await waitFor(() =>
    expect(queryOutcome(canvas)).toHaveTextContent(`Opened "${name}".`),
  );
};

/**
 * Saved views: choosing a view applies its query, and the filters, the
 * table and the pagination bar all follow it.
 */
export const SavedViews: Story = {
  name: "Saved views",
  parameters,
  render: (args) => renderSaved(args, { seed: [failedMachines] }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
  render: (args) => renderSaved(args, { seed: [failedMachines] }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("checkbox", { name: "running" }),
    );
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

/** Change a view as another tab would, from beside the collection. */
const renderAnotherTab = ({
  openAnotherTab,
}: {
  readonly openAnotherTab: () => ViewStore;
}): TemplateResult => {
  const other = useMemo(openAnotherTab, []);
  return html`<button
    type="button"
    class="ds button secondary"
    @click=${async () => {
      const found = await other.get(failedMachines.id);
      if (found.status === "found") {
        await other.update(found.view, { query: "status=pending" });
      }
    }}
    ><span class="label">Change it in another tab</span></button
  >`;
};

/**
 * Two tabs editing one view: the other tab saved the view first, so saving
 * here conflicts rather than overwriting it. The stored view is now the open
 * one: Overwrite saves this tab's query over it, and Discard changes applies
 * the stored query.
 */
export const AConflictBetweenTabs: Story = {
  name: "A conflict between tabs",
  parameters,
  render: (args) =>
    renderSaved(args, { seed: [failedMachines], between: renderAnotherTab }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await open(canvas, "Failed machines");
    await userEvent.click(
      canvas.getByRole("button", { name: "Change it in another tab" }),
    );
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
  render: (args) => renderSaved(args, { seed: [failedMachines] }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await open(canvas, "Failed machines");
    await userEvent.click(
      getViews(canvas).getByRole("button", { name: "Delete…" }),
    );
    const confirm = getViews(canvas).getByRole("dialog", {
      name: 'Delete "Failed machines"? This cannot be undone.',
    });
    await waitFor(() =>
      expect(readFocus()).toBe(
        within(confirm).getByRole("button", { name: "Cancel" }),
      ),
    );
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
  render: (args) => renderSaved(args, { seed: [wideHosts] }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
  render: (args) => renderSaved(args, { indexedDB: refusedStorage }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      getViews(canvas).getByText(
        "Saved views are unavailable: view storage is unavailable: the browser refused storage for this site.",
      ),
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
  parameters: spellCode({ navigation: true }),
  render: (args) =>
    renderSaved(args, {
      seed: [failedMachines],
      // A memory location stands in for the browser's here, so the story
      // never moves the page's own address.
      navigation: useMemo(() => createMemoryNavigation(), []),
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await open(canvas, "Failed machines");
    await waitFor(() =>
      expect(canvas.getByLabelText("Location")).toHaveTextContent(
        "/machines?view=failed-machines&status=failed&page=1&size=5",
      ),
    );
  },
};
