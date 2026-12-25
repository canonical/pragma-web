import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
  createRequestNavigation,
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
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useCallback, useState } from "react";
import { renderToString } from "react-dom/server";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { withAppScope } from "../../../../../../storybook/decorators/index.js";
import type { MachineProviderConfig } from "../../../../../../storybook/machines/index.js";
import pickStoryWords from "../../../../../../storybook/pickStoryWords.js";
import type { StoryWords } from "../../../../../../storybook/types.js";
import "../../../../../../storybook/noScripts.css";
import {
  showConsumerCode,
  useMachineProvider,
} from "../../../../../../storybook/machines/index.js";
import DataViews from "../../../Provider.js";
import { createColumns } from "../../renderers/DataTable/index.js";
import { DataViewsTable } from "../../renderers/DataViewsTable/index.js";
import Component from "./DataViewsFilters.js";
import type { DataViewsFiltersProps } from "./types.js";

/** The part's props, and the words the story's root speaks. */
type StoryArgs = DataViewsFiltersProps & StoryWords;

const meta = {
  title: "patterns/DataViews/Controls/Filters",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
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

const composition = `<DataViews provider={provider}>
  <DataViewsFilters />
  <DataViewsTable provider={provider} columns={columns} label="Machines" />
</DataViews>`;

const parts = ["DataViewsTable", "DataViews", "createColumns"];

/** A composed collection: a root, its filters and its table, in its words. */
function FilteredMachines({
  options,
  messages,
  ...args
}: StoryArgs & {
  readonly options?: MachineProviderConfig | undefined;
}): ReactElement {
  const provider = useMachineProvider(options);
  const words = pickStoryWords({ messages });
  return (
    <DataViews provider={provider} {...words}>
      <Component {...args} />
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
  (args) => <FilteredMachines {...args} options={options} />;

/** The table's record rows: every row but the header's. */
const recordRows = (canvas: {
  getAllByRole: (role: string) => HTMLElement[];
}) => canvas.getAllByRole("row").length - 1;

/** The query the provider starts on: only failed machines. */
const onlyFailed = "status=failed";

/** The query the provider starts on: machines with at least sixteen cores. */
const atLeastSixteenCores = "cores__gte=16";

/**
 * Default: one control per filterable field in the collection's schema — a
 * checkbox per status, and a from and a to bound for cores. Nothing is
 * applied, so every machine shows.
 */
export const Default: Story = {
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    render: composition,
  }),
  render: renderWith(),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Filters" })).toBeVisible();
    await waitFor(() => expect(recordRows(canvas)).toBe(12));
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(null);
  },
};

/**
 * A choice applied: the provider started on a query of only failed
 * machines, and the checkbox shows it. The checkbox is the applied query,
 * not a draft of it — there is no second query to apply or keep in step.
 */
export const ChoiceApplied: Story = {
  name: "Choice applied",
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    query: onlyFailed,
    render: composition,
  }),
  render: renderWith({ query: onlyFailed }),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
    await waitFor(() => expect(recordRows(canvas)).toBe(3));
  },
};

/** A bound applied: machines with at least sixteen cores. */
export const BoundApplied: Story = {
  name: "Bound applied",
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    query: atLeastSixteenCores,
    render: composition,
  }),
  render: renderWith({ query: atLeastSixteenCores }),
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    await waitFor(() => expect(recordRows(canvas)).toBe(4));
    // Scripting is enabled here: the clear control the enhancement drives
    // shows. In memory there is nowhere to submit to, so no submit is drawn.
    await expect(
      canvas.getByRole("button", { name: "Clear Cores from" }),
    ).toBeVisible();
    // By text: a hidden button has no accessible name to query by.
    await expect(
      canvas.queryByText("Apply filters", { selector: "button" }),
    ).toBeNull();
  },
};

/**
 * Scripted, at an address: the GET form's Apply filters is drawn and
 * hidden, since every edit applies as it is made.
 */
export const ScriptedWithAnAddress: Story = {
  name: "Scripted, with an address",
  parameters: showConsumerCode({
    parts,
    core: ["createWindowNavigation"],
    imports: `import { machineCollection, machines } from "./machines.js";
import { platform } from "./router.js";`,
    declarations: `${columnsCode}

// The page was opened at /machines?${atLeastSixteenCores}.`,
    navigation: "createWindowNavigation({ platform })",
    render: composition,
  }),
  render: function RenderScriptedWithAnAddress(args) {
    // A platform standing at the address, so the story never moves the
    // page's own.
    const [navigation] = useState(() => {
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
    });
    return <FilteredMachines {...args} options={{ navigation }} />;
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    // Hidden, so it has no accessible name to query by.
    const submit = canvasElement.querySelector("button[type=submit]");
    await expect(submit).toHaveTextContent("Apply filters");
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
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    query: twoLowerBounds,
    render: composition,
  }),
  render: renderWith({ query: twoLowerBounds }),
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Cores from")).toHaveValue(16);
    await expect(canvas.getByText("Cores from 4")).toBeVisible();
    await waitFor(() => expect(recordRows(canvas)).toBe(4));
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
 * by the schema — and, being a native number input carrying that minimum,
 * by the browser too — the sixteen-core restriction stays in force, and the
 * message beside the input says so: the value on screen is not what is
 * filtering the rows.
 */
export const InvalidEditKeepsTheRestriction: Story = {
  name: "Invalid edit keeps the restriction",
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    query: atLeastSixteenCores,
    render: composition,
  }),
  render: renderWith({ query: atLeastSixteenCores }),
  play: async ({ canvas }) => {
    const bound = canvas.getByLabelText<HTMLInputElement>("Cores from");
    await expect(bound).toHaveValue(16);
    await userEvent.clear(bound);
    await userEvent.type(bound, "0");
    await expect(bound).toHaveAttribute("aria-invalid", "true");
    await expect(bound).toHaveAccessibleDescription(
      /The previous restriction still applies\.$/,
    );
    await expect(bound.validity.rangeUnderflow).toBe(true);
    await waitFor(() => expect(recordRows(canvas)).toBe(4));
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
  parameters: showConsumerCode({
    parts,
    coreTypes: ["Source"],
    imports: `import { type Machine, machineCollection, machines } from "./machines.js";`,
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
    source: `withoutCores(
  createArraySource({ rows: machines, collection: machineCollection }),
)`,
    render: composition,
  }),
  render: renderWith({ source: createSourceWithoutCores }),
  play: async ({ canvas }) => {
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
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    facets,
    render: composition,
  }),
  render: renderWith({ facets }),
  play: async ({ canvas }) => {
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
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    query: noneFailed,
    facets,
    render: composition,
  }),
  render: renderWith({ query: noneFailed, facets }),
  play: async ({ canvas }) => {
    const excluded = canvas.getByRole("group", { name: "Status is none of" });
    await expect(
      within(excluded).getByRole("checkbox", { name: "failed" }),
    ).toBeChecked();
    await waitFor(() => expect(recordRows(canvas)).toBe(9));
    await expect(
      within(excluded).getByRole("button", {
        name: "Match any of these instead",
      }),
    ).toBeVisible();
  },
};

/** What the primary-filters story renders, as source text. */
const primaryComposition = `<DataViews provider={provider}>
  <DataViewsFilters primary={["status"]} />
  <DataViewsTable provider={provider} columns={columns} label="Machines" />
</DataViews>`;

/**
 * Primary filters: the status is marked primary, so its control shows by
 * default and the other fields wait under "More filters". Cores carries a
 * restriction — at least sixteen — so its control shows beside the status
 * rather than hiding what filters the rows.
 */
export const PrimaryFilters: Story = {
  name: "Primary filters",
  args: { primary: ["status"] },
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    query: atLeastSixteenCores,
    render: primaryComposition,
  }),
  render: renderWith({ query: atLeastSixteenCores }),
  play: async ({ canvas }) => {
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

/** What the spare machines' stories show alike: their collection and source. */
const spareSource = {
  core: ["createCollection"],
  imports: `import { type Machine, machines } from "./machines.js";`,
  source:
    "createArraySource({ rows: machines, collection: machineCollection })",
};

/** What the stories over the spare machines' table show alike. */
const spareCode = {
  ...spareSource,
  parts: ["DataViews", "createColumns"],
  declarations: `${spareCollectionCode}

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "memory", header: "Memory" },
    { field: "owner", header: "Owner" },
  ],
});`,
};

/** The filters as given, over the spare machines' table. */
const spellSpareComposition = (
  filters: string,
): string => `<DataViews provider={provider}>
  ${filters}
  <DataViewsTable columns={columns} label="Spare machines" />
</DataViews>`;

/** What the stories a server renders show alike: the filters alone. */
const spareFiltersCode = {
  ...spareSource,
  parts: ["DataViews"],
  declarations: spareCollectionCode,
  render: `<DataViews provider={provider}>
  <DataViewsFilters />
</DataViews>`,
};

/** A root over the spare machines, starting on one query, in its words. */
function FilteredSpareMachines({
  query,
  messages,
  ...args
}: StoryArgs & { readonly query: string }): ReactElement {
  const words = pickStoryWords({ messages });
  const [provider] = useState(() =>
    createDataViewsProvider({
      collection: spareMachineCollection,
      source: createArraySource({
        rows: spareMachines,
        collection: spareMachineCollection,
      }),
      initialState: { query },
    }),
  );
  return (
    <DataViews provider={provider} {...words}>
      <Component {...args} />
      <DataViewsTable
        provider={provider}
        columns={spareColumns}
        label="Spare machines"
        {...words}
      />
    </DataViews>
  );
}

/**
 * The query the new operators story starts on: hosts not containing `db`
 * and ending with `.com`, at least 8 GiB of memory, tagged both `ex-gpu`
 * and `ex-nvme`.
 */
const newOperators =
  "name__notContains=db&name__endsWith=.com&memory__gte=8192&tags=ex-gpu&tags__isAny__1=ex-nvme";

/**
 * The operators beyond containing and starting with. A text field matches
 * by the operator chosen beside its input — here, hosts that do not contain
 * `db` and end with `.com`, each with a control of its own. Memory is measured in MiB and typed in MiB or GiB, so `8 GiB` and
 * `8192` are one bound. Tags are a list, so two any-of restrictions ask for
 * both. Presence is filtered either way: Has a value, or Has no value.
 */
export const NewOperators: Story = {
  name: "New operators",
  parameters: showConsumerCode({
    ...spareCode,
    query: newOperators,
    render: spellSpareComposition("<DataViewsFilters />"),
  }),
  render: (args) => <FilteredSpareMachines {...args} query={newOperators} />,
  play: async ({ canvas }) => {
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
    await waitFor(() => expect(recordRows(canvas)).toBe(1));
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
    await waitFor(() => expect(recordRows(canvas)).toBe(1));
    const memory = canvas.getByRole("textbox", { name: "Memory from (MiB)" });
    await userEvent.clear(memory);
    await userEvent.type(memory, "16 GiB");
    // 16 GiB is 16384 MiB, more than its 8192.
    await waitFor(() =>
      expect(
        canvas.queryByRole("cell", { name: "cache-01.example.com" }),
      ).toBeNull(),
    );
    await userEvent.clear(memory);
    await userEvent.type(memory, "8 GiB");
    await waitFor(() => expect(recordRows(canvas)).toBe(1));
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
  parameters: showConsumerCode({
    ...spareCode,
    query: "owner__isSet=true",
    render: spellSpareComposition(`<DataViewsFilters primary={["name"]} />`),
  }),
  render: (args) => (
    <FilteredSpareMachines {...args} query="owner__isSet=true" />
  ),
  play: async ({ canvas }) => {
    const owner = canvas.getByRole("group", { name: "Owner" });
    await expect(
      within(owner).getByRole("radio", { name: "Has a value" }),
    ).toBeChecked();
    await waitFor(() => expect(recordRows(canvas)).toBe(3));
  },
};

/**
 * The spare machines' filters as a server renders them, never hydrated, in
 * the story's words: in memory, or at `href` over request navigation.
 */
function ServerRenderedSpareFilters({
  query,
  href,
  messages,
  ...args
}: StoryArgs & {
  readonly query: string;
  readonly href?: string;
}): ReactElement {
  const words = pickStoryWords({ messages });
  const [markup] = useState(() => {
    const provider = createDataViewsProvider({
      collection: spareMachineCollection,
      source: createArraySource({
        rows: spareMachines,
        collection: spareMachineCollection,
      }),
      ...(href === undefined
        ? { initialState: { query } }
        : { navigation: createRequestNavigation({ url: href }) }),
    });
    return renderToString(
      <DataViews provider={provider} {...words}>
        <Component {...args} />
      </DataViews>,
      // A page shows both stories in one document, and each render numbers its
      // ids from the start.
      { identifierPrefix: href === undefined ? "memory" : "href" },
    );
  });
  // The server's markup, placed as a browser parses it: React keeps no
  // children here, so it never touches them.
  const place = useCallback(
    (element: HTMLDivElement) => {
      element.innerHTML = markup;
      return () => {
        element.replaceChildren();
      };
    },
    [markup],
  );
  // Shown as a page with scripting disabled shows it: the enhancement's
  // controls hidden, the baseline's submit shown.
  return <div ref={place} className="no-scripts" />;
}

/** The query the no-JavaScript story starts on: a clause on each new operator. */
const newOperatorsWithoutScripts =
  "name__notContains=db&owner__isSet=false&memory__gte=8+GiB&tags=ex-gpu&tags__isAny__1=ex-nvme";

/**
 * Before any script runs, under the memory default: the server's markup of
 * the new controls, never hydrated. Each shows the state the provider
 * started on — the text the host must not contain, Has no value chosen,
 * the bound read in MiB, the second tag read-only after the set — and none
 * offers what needs a script: there is no select of how text matches and
 * no Clear button, and, with no address to lead to, the form has no
 * method, no names and no Apply filters, and the further tag has no Clear
 * link. The page is shown as one with scripting disabled shows it.
 */
export const NoJavaScriptMemoryFilters: Story = {
  name: "No JavaScript, memory",
  parameters: showConsumerCode({
    ...spareFiltersCode,
    query: newOperatorsWithoutScripts,
  }),
  render: (args) => (
    <ServerRenderedSpareFilters {...args} query={newOperatorsWithoutScripts} />
  ),
  play: async ({ canvas }) => {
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
 * Apply filters submits the form.
 */
export const NoJavaScriptHrefFilters: Story = {
  name: "No JavaScript, with an address",
  parameters: showConsumerCode({
    ...spareFiltersCode,
    request: `/machines?${newOperatorsWithoutScripts}`,
  }),
  render: (args) => (
    <ServerRenderedSpareFilters
      {...args}
      query=""
      href={`https://example.test/machines?${newOperatorsWithoutScripts}`}
    />
  ),
  play: async ({ canvas }) => {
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

/** The regions story's filters and table, over a provider built once. */
function RegionMachines({ messages, ...args }: StoryArgs): ReactElement {
  const [provider] = useState(() =>
    createDataViewsProvider({
      collection: regionCollection,
      source: createArraySource({
        rows: storyMachines,
        collection: regionCollection,
      }),
      facets: ["status", "region"],
    }),
  );
  const words = pickStoryWords({ messages });
  return (
    <DataViews provider={provider} {...words}>
      <Component {...args} />
      <DataViewsTable
        provider={provider}
        columns={regionColumns}
        label="Machines"
        {...words}
      />
    </DataViews>
  );
}

/**
 * The server's options, kept once seen: regions are a choice the schema
 * lists no options for, so the region facet lists them. Choosing the
 * failed machines leaves no failed machine in us-east-2, and the facet
 * drops it; the filter keeps listing it, so it can still be chosen.
 */
export const ServerOptionsKept: Story = {
  parameters: showConsumerCode({
    parts,
    core: ["createCollection"],
    imports: `import { type Machine, machines } from "./machines.js";`,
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
    facets: ["status", "region"],
    render: composition,
  }),
  render: (args) => <RegionMachines {...args} />,
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("checkbox", { name: "us-east-2" }),
      ).toHaveAccessibleDescription("4"),
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: "failed" }));
    await waitFor(() => expect(recordRows(canvas)).toBe(3));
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
  parameters: showConsumerCode({
    parts,
    declarations: columnsCode,
    render: primaryComposition,
  }),
  render: renderWith(),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("More filters"));
    await userEvent.type(canvas.getByLabelText("Host contains"), "alder");
    await waitFor(() => expect(recordRows(canvas)).toBe(1));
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
