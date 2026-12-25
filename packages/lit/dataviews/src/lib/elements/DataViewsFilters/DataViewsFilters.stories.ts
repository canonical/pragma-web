/*
 * Past the size a file usually keeps: the stories of the filters are the twins of
 * those React keeps in one file under the same title, in the same order, so
 * the two are read side by side, and they share this file's fixtures.
 */
import {
  type AnyDataViewsProvider,
  createArraySource,
  createCollection,
  createDataViewsProvider,
  createWindowNavigation,
} from "@canonical/dataviews-core";
import {
  createSourceWithoutCores,
  type Machine,
  machineCollection,
  spareMachineCollection,
  spareMachines,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { useMemo } from "storybook/preview-api";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { createColumns, type DeclaredColumns } from "../../../index.js";
import { withAppScope } from "../../../storybook/decorators/index.js";
import {
  findFramedPage,
  loadServerPage,
  queryDeep,
  renderWithoutScripts,
  replaceText,
  type StoryProviderConfig,
  type StoryWords,
  showCode,
  useStoryProvider,
} from "../../../storybook/index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import serverPages from "./DataViewsFilters.server.ts?server";
import "./index.js";
import type { DataViewsFiltersProps } from "./types.js";

/** The part's properties, and the words the story's root speaks. */
type StoryArgs = DataViewsFiltersProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/Filters",
  tags: ["experimental"],
  component: "ds-data-views-filters",
  decorators: [withAppScope],
  argTypes: {
    label: { control: "text" },
    primary: { control: "object" },
  },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});

const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;

const composition = `<ds-data-views .provider=\${provider}>
  <ds-data-views-filters></ds-data-views-filters>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
</ds-data-views>`;

const ELEMENTS = ["DataViews", "DataViewsFilters", "DataViewsTable"];

/** A root, its filters and a table over one provider, in the story's words. */
const renderOver = (
  args: StoryArgs,
  provider: AnyDataViewsProvider,
  table: { readonly label: string; readonly columns: DeclaredColumns<never> },
): TemplateResult =>
  html`<ds-data-views .provider=${provider} .messages=${args.messages}
    ><ds-data-views-filters
      label=${args.label ?? nothing}
      .primary=${args.primary}
    ></ds-data-views-filters
    ><ds-data-views-table
      label=${table.label}
      .columns=${table.columns}
    ></ds-data-views-table
  ></ds-data-views>`;

/** A composed collection of machines, set up by `config`. */
const renderWith =
  (config?: StoryProviderConfig): NonNullable<Story["render"]> =>
  (args) =>
    renderOver(args, useStoryProvider(config), { label: "Machines", columns });

/** The table's record rows: every row but the header's. */
const countRecordRows = (canvas: ReturnType<typeof queryDeep>): number =>
  canvas.getAllByRole("row").length - 1;

/** The query the provider starts on: only failed machines. */
const onlyFailed = "status=failed";

/** The query the provider starts on: machines with at least sixteen cores. */
const atLeastSixteenCores = "cores__gte=16";

/**
 * Default: one control per filterable field in the collection's schema, a
 * checkbox per status, and a from and a to bound for cores. Nothing is
 * applied, so every machine shows.
 */
export const Default: Story = {
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    render: composition,
  }),
  render: renderWith(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(canvas.getByRole("group", { name: "Filters" })).toBeVisible();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(12));
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(null);
  },
};

/**
 * A choice applied: the provider started on a query of only failed
 * machines, and the checkbox shows it. The checkbox is the applied query,
 * not a draft of it: there is no second query to apply or keep in step.
 */
export const ChoiceApplied: Story = {
  name: "Choice applied",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: onlyFailed,
    render: composition,
  }),
  render: renderWith({ query: onlyFailed }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(3));
  },
};

/** A bound applied: machines with at least sixteen cores. */
export const BoundApplied: Story = {
  name: "Bound applied",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: atLeastSixteenCores,
    render: composition,
  }),
  render: renderWith({ query: atLeastSixteenCores }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    await waitFor(() => expect(countRecordRows(canvas)).toBe(4));
    // Scripting is enabled here: the clear control the enhancement drives
    // shows. In memory there is nowhere to submit to, so no submit is drawn.
    await expect(
      canvas.getByRole("button", { name: "Clear Cores from" }),
    ).toBeVisible();
    await expect(
      canvas.queryByText("Apply filters", { selector: "button *" }),
    ).toBeNull();
  },
};

/**
 * Scripted, at an address: the GET form's Apply filters is drawn and
 * hidden, since every edit applies as it is made.
 */
export const ScriptedWithAnAddress: Story = {
  name: "Scripted, with an address",
  parameters: showCode({
    core: ["createWindowNavigation"],
    imports: ['import { platform } from "./router.js";'],
    elements: ELEMENTS,
    declarations: `${columnsCode}

// The page was opened at /machines?${atLeastSixteenCores}.`,
    navigation: "createWindowNavigation({ platform })",
    render: composition,
  }),
  render: (args) => {
    // A platform standing at the address, so the story never moves the
    // page's own.
    const navigation = useMemo(() => {
      let location = `https://example.test/machines?${atLeastSixteenCores}`;
      return createWindowNavigation({
        platform: {
          getLocation: () => location,
          navigate: (url) => {
            location = new URL(url, location).href;
          },
          subscribe: () => () => {},
        },
      });
    }, []);
    return renderOver(args, useStoryProvider({ navigation }), {
      label: "Machines",
      columns,
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    // Hidden, so it has no accessible name to query by.
    const submit = canvas.getByText("Apply filters").closest("button");
    await expect(submit).toHaveAttribute("type", "submit");
    await expect(submit).not.toBeVisible();
  },
};

/** The query the provider starts on: two lower bounds on cores, both in force. */
const twoLowerBounds = "cores__gte=16&cores__gte__1=4";

/**
 * Further restrictions applied: the link holds two lower bounds on cores,
 * and both restrict, so a machine must meet each. The bound's input edits
 * one; the other is shown read-only after it, with a Clear that removes it
 * alone. Without scripting, the Clear is a real link and a hidden input
 * carries the restriction through the form.
 */
export const FurtherConjunctsApplied: Story = {
  name: "Further conjuncts applied",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: twoLowerBounds,
    render: composition,
  }),
  render: renderWith({ query: twoLowerBounds }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    await expect(canvas.getByText("Cores from 4")).toBeVisible();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(4));
    await userEvent.click(
      canvas.getByRole("button", { name: "Clear Cores from 4" }),
    );
    await expect(canvas.queryByText("Cores from 4")).toBeNull();
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
  },
};

/**
 * An invalid edit keeps the restriction: sixteen cores was applied, then the
 * bound was edited below the schema's minimum of one. The edit is refused
 * by the schema and, being a native number input carrying that minimum, by
 * the browser too. The sixteen-core restriction stays in force, and the
 * message beside the input says so: the value on screen is not what is
 * filtering the rows.
 */
export const InvalidEditKeepsTheRestriction: Story = {
  name: "Invalid edit keeps the restriction",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: atLeastSixteenCores,
    render: composition,
  }),
  render: renderWith({ query: atLeastSixteenCores }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const bound = canvas.getByLabelText<HTMLInputElement>("Cores from");
    await expect(bound).toHaveValue(16);
    await replaceText(bound, "0");
    await expect(bound).toHaveAttribute("aria-invalid", "true");
    await expect(bound).toHaveAccessibleDescription(
      /The previous restriction still applies\.$/,
    );
    await expect(bound.validity.rangeUnderflow).toBe(true);
    await waitFor(() => expect(countRecordRows(canvas)).toBe(4));
  },
};

/**
 * A field the source cannot filter: this source declares no filter on
 * cores, so the filters offer none, though the collection has the field. A
 * control for a restriction the source would refuse would be a control that
 * does nothing.
 */
export const UndeclaredField: Story = {
  name: "Undeclared field",
  parameters: showCode({
    core: ["type Source"],
    elements: ELEMENTS,
    declarations: `${columnsCode}

// What a source declares is what the filters offer. An endpoint that cannot
// filter or order by cores leaves the field out of its declaration; this
// takes it out of the local source's, which declares every schema field.
const withoutCores = (source: Source<Machine>): Source<Machine> => {
  const { cores: _cores, ...filter } = source.capabilities.filter;
  return {
    ...source,
    capabilities: {
      ...source.capabilities,
      filter,
      sort: {
        ...source.capabilities.sort,
        fields: source.capabilities.sort.fields.filter(
          (field) => field !== "cores",
        ),
      },
    },
  };
};`,
    provider: `source: withoutCores(
    createArraySource({ rows: machines, collection: machineCollection }),
  ),`,
    render: composition,
  }),
  render: renderWith({ source: createSourceWithoutCores }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeVisible();
    await expect(canvas.queryByLabelText("Cores from")).toBeNull();
  },
};

/** The fields whose facets the faceted stories ask the source for. */
const facets = ["status", "cores"] as const;

/**
 * Counts beside the options and the range beside the bounds: the provider
 * asks its source for the status and cores facets, which the source computes
 * over every machine the query matches. Each count describes its checkbox,
 * and each end of the range its bound.
 */
export const CountsBesideOptions: Story = {
  name: "Counts beside options",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    facets,
    render: composition,
  }),
  render: renderWith({ facets }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole("checkbox", { name: "failed" }),
      ).toHaveAccessibleDescription("3"),
    );
    await expect(
      canvas.getByLabelText("Cores from"),
    ).toHaveAccessibleDescription(/^Lowest: \d+$/);
    await expect(canvas.getByLabelText("Cores to")).toHaveAccessibleDescription(
      /^Highest: \d+$/,
    );
  },
};

/** The query the provider starts on: every machine that is not failed. */
const noneFailed = "status__isNone=failed";

/**
 * None of the chosen statuses: the provider started on every machine that is
 * not failed, shown as the none-of set. It moves back to any-of in one step.
 */
export const NoneOfApplied: Story = {
  name: "None of applied",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: noneFailed,
    facets,
    render: composition,
  }),
  render: renderWith({ query: noneFailed, facets }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const excluded = canvas.getByRole("group", { name: "Status is none of" });
    await expect(
      within(excluded).getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(9));
    await expect(
      within(excluded).getByRole("button", {
        name: "Match any of these instead",
      }),
    ).toBeVisible();
  },
};

/** What the primary-filters stories draw, as source text. */
const primaryComposition = `<ds-data-views .provider=\${provider}>
  <ds-data-views-filters .primary=\${["status"]}></ds-data-views-filters>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
</ds-data-views>`;

/**
 * Primary filters: the status is marked primary, so its control shows by
 * default and the other fields wait under "More filters". Cores carries a
 * restriction, at least sixteen, so its control shows beside the status
 * rather than hiding what filters the rows.
 */
export const PrimaryFilters: Story = {
  name: "Primary filters",
  args: { primary: ["status"] },
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: atLeastSixteenCores,
    render: primaryComposition,
  }),
  render: renderWith({ query: atLeastSixteenCores }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeVisible();
    await expect(canvas.getByLabelText("Cores from")).toBeVisible();
    const host = canvas.getByLabelText("Host contains");
    await expect(host).not.toBeVisible();
    await userEvent.click(canvas.getByText("More filters"));
    await waitFor(() => expect(host).toBeVisible());
  },
};

/** The spare machines' columns: the host, its memory and its owner. */
const spareColumns = createColumns({
  collection: spareMachineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "memory", header: "Memory" },
    { field: "owner", header: "Owner" },
  ],
});

/** What the spare machines' stories show alike: their collection and source. */
const SPARE = {
  core: ["createCollection"],
  provider:
    "source: createArraySource({ rows: machines, collection: machineCollection }),",
};

/** The spare machines' collection, as an application declares it. */
const spareCollectionCode = `const machineCollection = createCollection({
  identify: (machine: Machine) => machine.id,
  noun: { singular: "machine", plural: "machines" },
  fields: [
    { field: "name", kind: "text", label: "Host" },
    {
      field: "memory",
      kind: "number",
      label: "Memory",
      min: 0,
      // Stored in MiB, typed in either unit.
      units: {
        base: "MiB",
        display: [
          { symbol: "MiB", factor: 1 },
          { symbol: "GiB", factor: 1024 },
        ],
      },
    },
    { field: "owner", kind: "presence", label: "Owner" },
    {
      field: "tags",
      kind: "choices",
      label: "Tags",
      options: ["ex-gpu", "ex-nvme"],
      multiple: true,
    },
  ],
});`;

/** What the stories over the spare machines' table show alike. */
const showSpareCode = (
  query: string,
  filters = "<ds-data-views-filters></ds-data-views-filters>",
): ReturnType<typeof showCode> =>
  showCode({
    ...SPARE,
    elements: ELEMENTS,
    declarations: `${spareCollectionCode}

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "memory", header: "Memory" },
    { field: "owner", header: "Owner" },
  ],
});`,
    query,
    render: `<ds-data-views .provider=\${provider}>
  ${filters}
  <ds-data-views-table .columns=\${columns} label="Spare machines"></ds-data-views-table>
</ds-data-views>`,
  });

/** What the stories a server draws show alike: the filters alone. */
const showServedCode = (
  page: Pick<Parameters<typeof showCode>[0], "query" | "request">,
): ReturnType<typeof showCode> =>
  showCode({
    ...SPARE,
    names: [],
    elements: ["DataViews", "DataViewsFilters"],
    declarations: spareCollectionCode,
    render: `<ds-data-views .provider=\${provider}>
  <ds-data-views-filters></ds-data-views-filters>
</ds-data-views>`,
    ...page,
  });

/** The query the stories a server draws start on: a clause on each operator. */
const SERVED_QUERY =
  "name__notContains=db&owner__isSet=false&memory__gte=8+GiB&tags=ex-gpu&tags__isAny__1=ex-nvme";

/** A root over the spare machines, starting on one query, in its words. */
const renderSpare = (args: StoryArgs, query: string): TemplateResult =>
  renderOver(
    args,
    useMemo(
      () =>
        createDataViewsProvider({
          collection: spareMachineCollection,
          source: createArraySource({
            rows: spareMachines,
            collection: spareMachineCollection,
          }),
          initialState: { query },
        }),
      [],
    ),
    { label: "Spare machines", columns: spareColumns },
  );

/**
 * The query the new operators story starts on: hosts not containing `db`
 * and ending with `.com`, at least 8 GiB of memory, tagged both `ex-gpu`
 * and `ex-nvme`.
 */
const newOperators =
  "name__notContains=db&name__endsWith=.com&memory__gte=8192&tags=ex-gpu&tags__isAny__1=ex-nvme";

/**
 * The operators beyond containing and starting with. A text field matches
 * by the operator chosen beside its input: here, hosts that do not contain
 * `db` and end with `.com`, each with a control of its own. Memory is
 * measured in MiB and typed in MiB or GiB, so `8 GiB` and `8192` are one
 * bound. Tags are a list, so two any-of restrictions ask for both. Presence
 * is filtered either way: Has a value, or Has no value.
 */
export const NewOperators: Story = {
  name: "New operators",
  parameters: showSpareCode(newOperators),
  render: (args) => renderSpare(args, newOperators),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("textbox", { name: "Host does not contain" }),
    ).toHaveValue("db");
    await expect(
      canvas
        .getAllByRole("combobox", { name: "How Host matches" })
        .map((select) => (select as HTMLSelectElement).value),
    ).toEqual(["notContains", "endsWith"]);
    await expect(
      canvas.getByRole("textbox", { name: "Memory from (MiB)" }),
    ).toHaveValue("8192");
    await expect(canvas.getByText("Tags is any of ex-nvme")).toBeVisible();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
    await expect(
      canvas.getByRole("cell", { name: "cache-01.example.com" }),
    ).toBeVisible();
    const owner = within(canvas.getByRole("group", { name: "Owner" }));
    await userEvent.click(owner.getByRole("radio", { name: "Has no value" }));
    // Its one machine has an owner, so none is left.
    await waitFor(() =>
      expect(
        canvas.queryByRole("cell", { name: "cache-01.example.com" }),
      ).toBeNull(),
    );
    await userEvent.click(owner.getByRole("radio", { name: "Any" }));
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
    const memory = canvas.getByRole<HTMLInputElement>("textbox", {
      name: "Memory from (MiB)",
    });
    await replaceText(memory, "16 GiB");
    // 16 GiB is 16384 MiB, more than its 8192.
    await waitFor(() =>
      expect(
        canvas.queryByRole("cell", { name: "cache-01.example.com" }),
      ).toBeNull(),
    );
    await replaceText(memory, "8 GiB");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
  },
};

/**
 * Presence restricted outside the primary filters: the host is marked
 * primary, so the owner's control shows only because the link restricts
 * it. Arrow keys choose each radio they reach, so moving onto Any removes
 * the restriction; the control stays where it stands while focus is inside
 * it, and moves under More filters once focus leaves.
 */
export const PresenceOutsideThePrimaryFilters: Story = {
  name: "Presence outside the primary filters",
  args: {
    primary: ["name"],
  },
  parameters: showSpareCode(
    "owner__isSet=true",
    `<ds-data-views-filters .primary=\${["name"]}></ds-data-views-filters>`,
  ),
  render: (args) => renderSpare(args, "owner__isSet=true"),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const owner = canvas.getByRole("group", { name: "Owner" });
    await expect(
      within(owner).getByRole("radio", { name: "Has a value" }),
    ).toBeChecked();
    await waitFor(() => expect(countRecordRows(canvas)).toBe(3));
  },
};

/**
 * Before any script runs, under the memory default: the server's markup of
 * the new controls, in a frame that runs no script. Each shows the state the
 * provider started on: the text the host must not contain, Has no value
 * chosen, the bound read in MiB, the second tag read-only after the set. None
 * offers what needs a script: there is no select of how text matches and no
 * Clear button, and, with no address to lead to, the form has no method, no
 * names and no Apply filters, and the further tag has no Clear link.
 */
export const NoJavaScriptMemoryFilters: Story = {
  name: "No JavaScript, memory",
  parameters: showServedCode({ query: SERVED_QUERY }),
  loaders: [
    loadServerPage(
      serverPages,
      "memory",
      () => import("./DataViewsFilters.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The filters, in memory", {
      follow: page.follow,
    }),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(
      canvas.getByRole("textbox", { name: "Host does not contain" }),
    ).toHaveValue("db");
    await expect(
      canvas.queryByRole("combobox", { name: "How Host matches" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("radio", { name: "Has no value" }),
    ).toBeChecked();
    await expect(
      canvas.getByRole("textbox", { name: "Memory from (MiB)" }),
    ).toHaveValue("8192");
    await expect(canvas.getByText("Tags is any of ex-nvme")).toBeVisible();
    await expect(canvas.queryByRole("link", { name: /^Clear/ })).toBeNull();
    for (const clear of canvas
      .getAllByRole("button", { hidden: true })
      .filter((button) => button.textContent?.startsWith("Clear"))) {
      await expect(clear).not.toBeVisible();
    }
    await expect(
      canvas.queryByRole("button", { name: "Apply filters" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("textbox", { name: "Host does not contain" }),
    ).not.toHaveAttribute("name");
  },
};

/**
 * Before any script runs, at an address: the same controls in a GET form.
 * Each is named for its parameter, the further tag's Clear is a link, and
 * Apply filters submits the form: the page each leads to shows in the frame.
 */
export const NoJavaScriptHrefFilters: Story = {
  name: "No JavaScript, with an address",
  parameters: showServedCode({ request: `/machines?${SERVED_QUERY}` }),
  loaders: [
    loadServerPage(
      serverPages,
      "href",
      () => import("./DataViewsFilters.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The filters, with an address", {
      follow: page.follow,
    }),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(
      canvas.getByRole("textbox", { name: "Host does not contain" }),
    ).toHaveAttribute("name", "name__notContains");
    await expect(canvas.getByRole("link", { name: /^Clear/ })).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Apply filters" }),
    ).toBeVisible();
  },
};

/**
 * The machines with their regions as a choice whose options are the
 * server's: the schema lists none, so the facet lists them.
 */
const regionCollection = createCollection({
  identify: (machine: Machine) => machine.id,
  fields: [
    {
      field: "status",
      kind: "choices",
      label: "Status",
      options: ["running", "failed", "pending"],
    },
    { field: "region", kind: "choices", label: "Region" },
  ],
});

/** The regions story's columns, over its own collection. */
const regionColumns = createColumns({
  collection: regionCollection,
  columns: [{ field: "status" }, { field: "region" }],
});

/**
 * The server's options, kept once seen: regions are a choice the schema
 * lists no options for, so the region facet lists them. Choosing the
 * failed machines leaves no failed machine in us-east-2, and the facet
 * drops it; the filter keeps listing it, so it can still be chosen.
 */
export const ServerOptionsKept: Story = {
  parameters: showCode({
    core: ["createCollection"],
    elements: ELEMENTS,
    declarations: `// Regions are a choice whose options the server lists.
const machineCollection = createCollection({
  identify: (machine: Machine) => machine.id,
  fields: [
    { field: "status", kind: "choices", label: "Status", options: ["running", "failed", "pending"] },
    { field: "region", kind: "choices", label: "Region" },
  ],
});

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "status" },
    { field: "region" },
  ],
});`,
    provider:
      "source: createArraySource({ rows: machines, collection: machineCollection }),",
    facets: ["status", "region"],
    render: composition,
  }),
  render: (args) =>
    renderOver(
      args,
      useMemo(
        () =>
          createDataViewsProvider({
            collection: regionCollection,
            source: createArraySource({
              rows: storyMachines,
              collection: regionCollection,
            }),
            facets: ["status", "region"],
          }),
        [],
      ),
      { label: "Machines", columns: regionColumns },
    ),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole("checkbox", { name: "us-east-2" }),
      ).toHaveAccessibleDescription("4"),
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: "failed" }));
    await waitFor(() => expect(countRecordRows(canvas)).toBe(3));
    await expect(
      canvas.getByRole("checkbox", { name: "us-east-2" }),
    ).toBeInTheDocument();
  },
};

/**
 * The More filters pin: while the disclosure is open, a field restricted
 * inside it stays inside, where the reader is typing; once it closes, the
 * restricted field shows beside the primary ones.
 */
export const MoreFiltersPinned: Story = {
  args: { primary: ["status"] },
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    render: primaryComposition,
  }),
  render: renderWith(),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(canvas.getByText("More filters"));
    await userEvent.type(canvas.getByLabelText("Host contains"), "alder");
    await waitFor(() => expect(countRecordRows(canvas)).toBe(1));
    await expect(
      canvas.getByLabelText("Host contains").closest("details"),
    ).not.toBeNull();
    await userEvent.click(canvas.getByText("More filters"));
    await waitFor(() =>
      expect(
        canvas.getByLabelText("Host contains").closest("details"),
      ).toBeNull(),
    );
  },
};
