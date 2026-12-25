import {
  createMemoryNavigation,
  type NavigationAdapter,
  type ViewDraft,
} from "@canonical/dataviews-core";
import {
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { useMemo } from "storybook/preview-api";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { DataViewsProps } from "../../index.js";
import { createColumns } from "../../index.js";
import "../../lib/elements/DataViews/index.js";
import "../../lib/elements/DataViewsActionBar/index.js";
import "../../lib/elements/DataViewsFilters/index.js";
import "../../lib/elements/DataViewsPagination/index.js";
import "../../lib/elements/DataViewsSavedViews/index.js";
import "../../lib/elements/DataViewsSearch/index.js";
import "../../lib/elements/DataViewsTable/index.js";
import { withAppScope } from "../../storybook/decorators/index.js";
import {
  type MachineProvider,
  queryDeep,
  readFocus,
  renderLocation,
  type StoryWords,
  showCode,
  useStoryProvider,
  useStoryViewStore,
  withoutControls,
} from "../../storybook/index.js";
import StartOver from "./common/StartOver.js";

const meta = {
  title: "Documentation/Guides/Composition",
  tags: ["experimental"],
  component: "ds-data-views",
  decorators: [withAppScope],
  argTypes: {
    provider: {
      control: false,
      type: { name: "other", value: "DataViewsProvider", required: true },
    },
    ...withoutControls("labels", "default-slot"),
  },
} satisfies Meta<DataViewsProps>;

export default meta;
type Story = StoryObj<StoryWords>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name" },
    { field: "status" },
    { field: "cores" },
    { field: "owner" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name" },
    { field: "status" },
    { field: "cores" },
    { field: "owner" },
  ],
});`;

/** The namer the connected table reads, declared at module scope. */
const nameMachineCode = `const nameMachine = (machine: Machine) => machine.name;`;

const nameMachine = (machine: Machine): string => machine.name;

type Canvas = ReturnType<typeof queryDeep>;

/** The pagination bar's summary: the filters hold status regions of their own. */
const getSummary = (canvas: Canvas): HTMLElement =>
  within(canvas.getByRole("navigation", { name: "Pagination" })).getByRole(
    "status",
  );

/**
 * The root and its parts over one provider, as an application lays them
 * out, speaking `messages` when given.
 */
const renderCollection = (
  { messages }: StoryWords,
  provider: MachineProvider,
  between: TemplateResult | typeof nothing = nothing,
): TemplateResult =>
  html`<ds-data-views .provider=${provider} .messages=${messages}
    >${
      provider.views === null
        ? nothing
        : html`<ds-data-views-saved-views></ds-data-views-saved-views>`
    }<ds-data-views-search label="Search machines"></ds-data-views-search
    ><ds-data-views-filters></ds-data-views-filters>${between}<ds-data-views-table
      label="Machines"
      selectable
      .columns=${columns}
      .getRowLabel=${nameMachine}
    ></ds-data-views-table
    ><ds-data-views-pagination .sizes=${[5, 10, 25]}></ds-data-views-pagination
    ><ds-data-views-action-bar></ds-data-views-action-bar
  ></ds-data-views>`;

const selectTwo = (provider: MachineProvider): void => {
  provider.store.selection.add(["m-02", "m-06"]);
};

/** A saved view the screen's store opens with. */
const failedMachines: ViewDraft = {
  id: "failed-machines",
  name: "Failed machines",
  query: "status=failed",
  presentation: {},
};

const DEFAULT_SOURCE = `source: createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["name", "owner"],
  }),
  // The router's platform surface: anything with getLocation, navigate
  // and subscribe. The provider adopts the query it carries and writes
  // every edit back.
  navigation: createWindowNavigation({ platform }),`;

const partsCode = `  <ds-data-views-search label="Search machines"></ds-data-views-search>
  <ds-data-views-filters></ds-data-views-filters>
  <ds-data-views-table
    label="Machines"
    selectable
    .columns=\${columns}
    .getRowLabel=\${nameMachine}
  ></ds-data-views-table>
  <ds-data-views-pagination .sizes=\${[5, 10, 25]}></ds-data-views-pagination>
  <ds-data-views-action-bar></ds-data-views-action-bar>`;

const PARTS = [
  "DataViews",
  "DataViewsActionBar",
  "DataViewsFilters",
  "DataViewsPagination",
  "DataViewsSearch",
  "DataViewsTable",
];

/**
 * The whole screen: one provider over a source, a location and a store of
 * saved views, and every part reading it. The views open a query, the
 * filters edit it, the table shows the rows that answer it, the action bar
 * acts on the selection, and the pagination bar pages the window. None of
 * them takes a copy of the query, the window or the selection; the URL and
 * the store follow the provider, which owns both loops.
 */
export const ConnectedParts: Story = {
  name: "Connected parts",
  parameters: showCode({
    core: ["createSavedViews", "createWindowNavigation"],
    imports: [
      'import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";',
      'import { platform } from "./router.js";',
    ],
    elements: [...PARTS, "DataViewsSavedViews"].sort(),
    declarations: `${columnsCode}

${nameMachineCode}

// One store per collection, for as long as the application runs.
const store = createIndexedDBViewStore({
  indexedDB: globalThis.indexedDB,
  database: "machines-views",
  collection: "machines",
  partition: null,
});`,
    provider: `${DEFAULT_SOURCE}
  views: createSavedViews(store),
  persistor: store,`,
    query: "page=1&size=5",
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-saved-views></ds-data-views-saved-views>
${partsCode}
</ds-data-views>`,
  }),
  render: (args) => {
    // A memory location and a story's own store stand in for the browser's
    // here, so the story never moves the page's own address or its views.
    const navigation = useMemo(() => createMemoryNavigation(), []);
    const { store } = useStoryViewStore({ seed: [failedMachines] });
    return renderCollection(
      args,
      useStoryProvider({
        query: "page=1&size=5",
        prepare: selectTwo,
        navigation,
        views: store,
      }),
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(
      canvas.getByRole("group", { name: "Selection actions" }),
    ).toHaveTextContent("2 machines selected");
    const savedViews = canvas.getByRole("group", { name: "Saved views" });
    await expect(savedViews).toBeVisible();
    const saveAs = await waitFor(() => {
      const button = within(savedViews).getByRole("button", {
        name: "Save as…",
      });
      expect(button).toBeEnabled();
      return button;
    });
    // The button changes colour as it is enabled, and the accessibility check
    // that follows the play reads the colours drawn by then.
    await Promise.allSettled(
      saveAs.getAnimations().map(({ finished }) => finished),
    );
  },
};

/** The code the stories of a query in the URL show. */
const queryInTheUrlCode = showCode({
  core: ["createWindowNavigation"],
  imports: ['import { platform } from "./router.js";'],
  elements: PARTS,
  declarations: `${columnsCode}

${nameMachineCode}`,
  provider: DEFAULT_SOURCE,
  render: `<ds-data-views .provider=\${provider}>
${partsCode}
</ds-data-views>`,
});

/** A story's machines over a memory location that arrived carrying a query. */
const renderArrivedAt =
  (
    params: string,
    between: (
      navigation: NavigationAdapter,
      provider: MachineProvider,
    ) => TemplateResult,
  ): NonNullable<Story["render"]> =>
  (args) => {
    // A memory location stands in for the browser's here, so the story
    // never moves the page's own address.
    const navigation = useMemo(() => createMemoryNavigation({ params }), []);
    const provider = useStoryProvider({ query: "page=1&size=5", navigation });
    return renderCollection(args, provider, between(navigation, provider));
  };

/**
 * The query in the URL: the location arrived carrying `status=failed`, so
 * the provider adopted it, and running machines were then added in the
 * filters, which wrote the query back to the location as a history entry.
 * A filter is a step Back returns from, while typing in the search replaces
 * the entry. A link carrying a clause the source refuses stays in the URL,
 * and the filters list it with its reasons.
 */
export const QueryInTheUrl: Story = {
  name: "Query in the URL",
  parameters: queryInTheUrlCode,
  render: renderArrivedAt("status=failed", renderLocation),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(canvas.getByRole("checkbox", { name: "failed" })).toBeChecked(),
    );
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    // An edit the filters make is written back to the location.
    await userEvent.click(canvas.getByRole("checkbox", { name: "running" }));
    await waitFor(() =>
      expect(canvas.getByLabelText("Location")).toHaveTextContent(
        /status=failed.*status=running|status=running.*status=failed/,
      ),
    );
    await waitFor(() =>
      // The location carried no page size, so the default page holds all
      // nine.
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–9 out of 9 machines",
      ),
    );
  },
};

/**
 * Start over: the location arrived carrying `status=failed`, and the control
 * puts back the state the provider was built with, in the location too.
 */
export const StartingOver: Story = {
  name: "Start over",
  parameters: showCode({
    names: ["createColumns", "DataViewsController", "DataViewsResetController"],
    core: ["createWindowNavigation"],
    lit: ["LitElement"],
    imports: ['import { platform } from "./router.js";'],
    elements: PARTS,
    declarations: `${columnsCode}

${nameMachineCode}

// A button that keeps its place, and the focus on it, while there is nothing
// to reset.
class StartOver extends LitElement {
  private readonly dataViews = new DataViewsController(this, machineCollection);
  private readonly whole = new DataViewsResetController(
    this,
    () => this.dataViews.scope?.store,
  );

  // In the page's own tree, so the page's styles reach its button.
  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  protected override render() {
    const { resettable, reset } = this.whole;
    return html\`<button
      type="button"
      aria-disabled=\${String(!resettable)}
      @click=\${resettable ? reset : undefined}
    >
      Start over
    </button>\`;
  }
}

customElements.define("app-start-over", StartOver);`,
    provider: DEFAULT_SOURCE,
    query: "page=1&size=5",
    render: `<ds-data-views .provider=\${provider}>
  <app-start-over></app-start-over>
${partsCode}
</ds-data-views>`,
  }),
  render: renderArrivedAt(
    "status=failed&page=1&size=5",
    (_navigation, provider) =>
      // The application's own element, made once and handed its store.
      html`${useMemo(
        () => Object.assign(new StartOver(), { store: provider.store }),
        [],
      )}`,
  ),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    const startOver = canvas.getByRole("button", { name: "Start over" });
    await userEvent.click(startOver);
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(startOver).toHaveAttribute("aria-disabled", "true");
    await expect(readFocus()).toBe(startOver);
  },
};

/**
 * A link with a refused filter: the link carried `status=melted`, which is no
 * status a machine has. Leaving it out would show every machine, wider than
 * the link asked for, so nothing runs: the table says the link could not be
 * followed and why, and the filters list the clause with a Clear control.
 * Clearing it removes the clause from the URL, and the query runs over all
 * twelve machines.
 */
export const LinkWithARefusedFilter: Story = {
  name: "Link with a refused filter",
  parameters: queryInTheUrlCode,
  render: renderArrivedAt("status=melted", renderLocation),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByText(
        'This link could not be followed: "melted" is not an option of "status".',
      ),
    ).toBeInTheDocument();
    const refusals = canvas.getByRole("list", {
      name: "Not applied from the link",
    });
    await expect(
      within(refusals).getByRole("button", { name: "Clear Status" }),
    ).toBeInTheDocument();
    // Nothing ran, and the link stands in the URL until it is cleared.
    await expect(canvas.getByLabelText("Location")).toHaveTextContent(
      "status=melted",
    );
  },
};

/**
 * A link with a refused sort: the link asked to order by a field the machines
 * do not have. An ordering narrows nothing, so the rows come in the source's
 * own order and the filters list the refused sort, with nothing to clear.
 */
export const LinkWithARefusedSort: Story = {
  name: "Link with a refused sort",
  parameters: queryInTheUrlCode,
  render: renderArrivedAt("sort=colour__asc", renderLocation),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(getSummary(canvas)).toHaveTextContent(
        "Showing 1–12 out of 12 machines",
      ),
    );
    const refusals = canvas.getByRole("list", {
      name: "Not applied from the link",
    });
    await expect(refusals).toHaveTextContent(
      'Sort: "colour" is not a field of this collection.',
    );
    await expect(within(refusals).queryByRole("button")).toBeNull();
  },
};
