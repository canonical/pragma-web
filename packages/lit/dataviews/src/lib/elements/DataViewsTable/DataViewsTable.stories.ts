/*
 * Past the size a file usually keeps: the stories of the table are the twins of
 * those React keeps in one file under the same title, in the same order, so the
 * two are read side by side, and they share this file's lists of columns and
 * the code shown for each.
 */
import {
  buildMachines,
  createEmptySource,
  createFailingSource,
  createForbiddingSource,
  createMachineSource,
  createOneTermSource,
  createPendingSource,
  type Machine,
  machineCollection,
  readHostName,
  type SortableField,
} from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  createColumns,
  type DeclaredColumns,
  observe,
} from "../../../index.js";
import {
  withAppScope,
  withFlexColumn,
  withFrame,
  withGridTrack,
} from "../../../storybook/decorators/index.js";
import {
  type MachineFields,
  type MachineProvider,
  queryDeep,
  readFocus,
  type StoryProviderConfig,
  type StoryWords,
  showCode,
  useStoryProvider,
  withoutControls,
} from "../../../storybook/index.js";
import {
  type DataTableVirtualization,
  virtualizeRows,
} from "../../virtualization/index.js";
import "../DataViewsPagination/index.js";
import type { ProvidedProps } from "../../types.js";
import "./index.js";
import type { DataViewsTableProps } from "./types.js";

/** The table's own attributes, and the words its story speaks: its args. */
type StoryTableProps = StoryWords & {
  readonly label: string;
  readonly selectable?: boolean;
};

const meta = {
  title: "patterns/DataViews/Renderers/DataTable",
  tags: ["experimental"],
  component: "ds-data-views-table",
  decorators: [withAppScope],
  args: {
    label: "Machines",
  },
  // Each story supplies its own provider, columns and callbacks: they stay in the
  // reference, but none of them is a value a control can edit.
  argTypes: {
    label: { control: "text", type: { name: "string", required: true } },
    selectable: { control: "boolean" },
    provider: { control: false },
    columns: {
      control: false,
      type: { name: "other", value: "DeclaredColumns", required: true },
    },
    getRowLabel: { control: false },
    renderStatus: { control: false },
    virtualization: { control: false },
    ...withoutControls("labels", "settings", "id", "table-part"),
  },
} satisfies Meta<StoryTableProps & DataViewsTableProps & ProvidedProps>;

export default meta;
type Story = StoryObj<StoryTableProps>;

/** What a story sets on the table's element beside its args. */
type TablePlacement = {
  /** The element's own style. */
  readonly style?: string | undefined;
  /**
   * The greatest height of the table itself, as CSS spells one: the page
   * sets it on the table's part, where it wins over the screen's height.
   */
  readonly maxBlockSize?: string | undefined;
  readonly virtualization?: DataTableVirtualization | undefined;
};

/** The table over a provider bound to the story's own source. */
const renderTable = (
  args: StoryTableProps,
  provider: MachineProvider,
  columns: DeclaredColumns<Machine>,
  getRowLabel: ((machine: Machine) => string) | undefined = readHostName,
  { style, maxBlockSize, virtualization }: TablePlacement = {},
): TemplateResult =>
  html`${
    maxBlockSize === undefined
      ? nothing
      : html`<style>
          ds-data-views-table::part(table) {
            max-block-size: ${maxBlockSize};
          }
        </style>`
  }<ds-data-views-table
    label=${args.label}
    style=${style ?? nothing}
    ?selectable=${args.selectable === true}
    .provider=${provider}
    .columns=${columns}
    .getRowLabel=${getRowLabel}
    .messages=${args.messages}
    .virtualization=${virtualization}
  ></ds-data-views-table>`;

/** A story's render: its args, over its own collection and columns. */
const renderMachines =
  (
    columns: DeclaredColumns<Machine>,
    options?: StoryProviderConfig,
  ): NonNullable<Story["render"]> =>
  (args) =>
    renderTable(args, useStoryProvider(options), columns);

/** A heading that states its column's sizing rule under its name. */
const renderRuledHeader = (name: string, rule: string): TemplateResult =>
  html`${name}<br /><span
      style="font-weight: var(--typography-text-primary-font-weight)"
      >${rule}</span
    >`;

/** The columns a story declares, over the machine collection. */
type MachineColumns = Parameters<
  typeof createColumns<MachineFields, Machine>
>[0]["columns"];

const plainColumnList: MachineColumns = [
  { field: "name", header: "Host" },
  { field: "status", header: "Status" },
  { field: "region", header: "Region" },
  { field: "cores", header: "Cores" },
  { field: "owner", header: "Owner" },
];

const plainColumns = createColumns({
  collection: machineCollection,
  columns: plainColumnList,
});

// Every sortable column below is built through this helper, whose type holds
// it to a field the example source orders by. A `sortable` column on any
// other field would draw a plain heading; no story shows one.
const declareSortableColumn = (field: SortableField, header: string) =>
  ({ field, header, sortable: true }) as const;

const sortableColumnList: MachineColumns = [
  declareSortableColumn("name", "Host"),
  declareSortableColumn("status", "Status"),
  { field: "region", header: "Region" },
  declareSortableColumn("cores", "Cores"),
  { field: "owner", header: "Owner" },
];

const sortableColumns = createColumns({
  collection: machineCollection,
  columns: sortableColumnList,
});

const sizedColumnList: MachineColumns = [
  {
    field: "name",
    header: renderRuledHeader("Host", "flex ×2 · min 160"),
    sizing: { kind: "flex", weight: 2, minPx: 160 },
  },
  {
    field: "status",
    header: renderRuledHeader("Status", "fixed 112"),
    sizing: { kind: "fixed", px: 112 },
  },
  {
    field: "region",
    header: renderRuledHeader("Region", "flex ×1 · 96–144"),
    sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 },
  },
  {
    field: "cores",
    header: renderRuledHeader("Cores", "fixed 80"),
    sizing: { kind: "fixed", px: 80 },
  },
  {
    field: "owner",
    header: renderRuledHeader("Owner", "flex ×1 · min 96"),
    sizing: { kind: "flex", weight: 1, minPx: 96 },
  },
];

const sizedColumns = createColumns({
  collection: machineCollection,
  columns: sizedColumnList,
});

/** The sized columns under their plain headings. */
const plainSizedColumnList: MachineColumns = sizedColumnList.map((column) =>
  column.field === undefined
    ? column
    : {
        ...column,
        header: plainColumnList.find(({ field }) => field === column.field)
          ?.header,
      },
);

/** Declare the columns with the named fields' marked resizable. */
const declareResizable = (columns: MachineColumns, fields: readonly string[]) =>
  createColumns({
    collection: machineCollection,
    columns: columns.map((column) =>
      column.field !== undefined && fields.includes(column.field)
        ? { ...column, resizable: true }
        : column,
    ),
  });

const sortBy =
  (field: SortableField, direction: "asc" | "desc") =>
  (provider: MachineProvider): void => {
    provider.store.query.setSort([{ field, direction }]);
  };

const sortByStatus = sortBy("status", "asc");

const sortByCoresDescending = sortBy("cores", "desc");

const selectOnAndOffThePage = (provider: MachineProvider): void => {
  provider.store.selection.add(["m-02", "m-09"]);
};

const searchForNothing = (provider: MachineProvider): void => {
  provider.store.query.setSearch("quartz");
};

/** The table, as a story's consumer code draws it. */
const tableCode = `<ds-data-views-table
  .provider=\${provider}
  .columns=\${columns}
  label="Machines"
></ds-data-views-table>`;

/** The table with the pagination beside it, over the same provider. */
const paginatedTableCode = `${tableCode}
<ds-data-views-pagination
  .provider=\${provider}
  .sizes=\${[5, 10, 25]}
></ds-data-views-pagination>`;

/** The table with its selection column, named by host. */
const selectableTableCode = `<ds-data-views-table
  .provider=\${provider}
  .columns=\${columns}
  .getRowLabel=\${nameMachine}
  label="Machines"
  selectable
></ds-data-views-table>`;

/** The namer a selectable table reads, declared at module scope. */
const nameMachineCode = `const nameMachine = (machine: Machine) => machine.name;`;

/** The table inside a frame of the given width. */
const spellFramedTableCode = (width: string): string =>
  `<div style="max-width: ${width}">
  ${tableCode.replaceAll("\n", "\n  ")}
</div>`;

const plainColumnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;

const sortableColumnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`;

const sizedColumnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "flex", weight: 2, minPx: 160 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "region", header: "Region", sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 } },
    { field: "cores", header: "Cores", sizing: { kind: "fixed", px: 80 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 } },
  ],
});`;

const TABLE = ["DataViewsTable"];

/** The element a part of the table is drawn by: the host of its shadow root. */
const findHost = (inner: Element): HTMLElement => {
  const root = inner.getRootNode();
  if (!(root instanceof ShadowRoot) || !(root.host instanceof HTMLElement)) {
    throw new Error("expected an element in a shadow root");
  }
  return root.host;
};

/** Press one key on a control, `times` times over. */
const press = async (
  control: HTMLElement,
  key: string,
  times: number,
): Promise<void> => {
  control.focus();
  await userEvent.keyboard(`{${key}>${times}/}`);
};

/** An element's rendered width, in whole pixels. */
const measureWidth = (element: HTMLElement): number =>
  Math.round(element.getBoundingClientRect().width);

/**
 * Default: every column shows the field it names, as text. The rows share
 * one track list, so every column lines up without a width on any cell. The
 * header row sits on the second background layer, and a row takes the ghost
 * fill under the pointer.
 */
export const Default: Story = {
  parameters: showCode({
    elements: TABLE,
    declarations: plainColumnsCode,
    render: tableCode,
  }),
  render: renderMachines(plainColumns),
};

/** The table with the pagination beside it, five rows a page. */
const renderWithPagination = (
  args: StoryTableProps,
  provider: MachineProvider,
  placement?: TablePlacement,
): TemplateResult =>
  html`${renderTable(args, provider, plainColumns, readHostName, placement)}<ds-data-views-pagination
      .provider=${provider}
      .sizes=${[5, 10, 25]}
      .messages=${args.messages}
    ></ds-data-views-pagination>`;

/** With pagination: the bar beside the table, over the same provider. */
export const WithPagination: Story = {
  parameters: showCode({
    elements: ["DataViewsPagination", "DataViewsTable"],
    declarations: plainColumnsCode,
    query: "page=1&size=5",
    render: paginatedTableCode,
  }),
  render: (args) =>
    renderWithPagination(args, useStoryProvider({ query: "page=1&size=5" })),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const table = await canvas.findByRole("table", { name: "Machines" });
    const bar = canvas.getByRole("navigation", { name: "Pagination" });
    await expect(within(table).queryByRole("navigation")).toBeNull();
    // Outside the table's element, and right after it.
    await expect(findHost(table).nextElementSibling).toBe(findHost(bar));
  },
};

/** A grid track narrower than the columns: the table, not the page, scrolls. */
export const InANarrowGrid: Story = {
  tags: ["!dev", "!autodocs"],
  parameters: showCode({
    elements: TABLE,
    declarations: sizedColumnsCode,
    render: `<div style="display: grid; grid-template-columns: 1fr; width: 20rem">
  ${tableCode.replaceAll("\n", "\n  ")}
</div>`,
  }),
  decorators: [withGridTrack("20rem")],
  render: renderMachines(sizedColumns),
  play: async ({ canvasElement }) => {
    const table = await queryDeep(canvasElement).findByRole("table", {
      name: "Machines",
    });
    const element = findHost(table);
    const track = element.parentElement;
    if (track === null) {
      throw new Error("expected the table in its grid");
    }
    await expect(
      Math.abs(
        element.getBoundingClientRect().width -
          track.getBoundingClientRect().width,
      ),
    ).toBeLessThanOrEqual(1);
    await expect(table.scrollWidth).toBeGreaterThan(table.clientWidth);
  },
};

/** A column flex box shorter than the rows: the table, not the page, scrolls. */
export const InAShortFlexColumn: Story = {
  tags: ["!dev", "!autodocs"],
  parameters: showCode({
    elements: TABLE,
    declarations: plainColumnsCode,
    query: "page=1&size=25",
    render: `<div style="display: flex; flex-direction: column; height: 16rem">
  ${tableCode.replaceAll("\n", "\n  ")}
</div>`,
  }),
  decorators: [withFlexColumn("16rem")],
  render: renderMachines(plainColumns, { query: "page=1&size=25" }),
  play: async ({ canvasElement }) => {
    const table = await queryDeep(canvasElement).findByRole("table", {
      name: "Machines",
    });
    // Every machine on one page: twelve rows under the header.
    await waitFor(() =>
      expect(within(table).getAllByRole("row")).toHaveLength(13),
    );
    const element = findHost(table);
    const column = element.parentElement;
    if (column === null) {
      throw new Error("expected the table in its column");
    }
    await expect(
      Math.abs(
        element.getBoundingClientRect().height -
          column.getBoundingClientRect().height,
      ),
    ).toBeLessThanOrEqual(1);
    await expect(table.scrollHeight).toBeGreaterThan(table.clientHeight);
  },
};

/** 24px: a dense row, the border beneath it included. */
const virtualization = virtualizeRows({ estimatedRowHeight: 24 });

/** Ten thousand machines, all in one window. */
const tenThousand: StoryProviderConfig = {
  source: () => createMachineSource({ rows: buildMachines(10_000) }),
  query: "page=1&size=10000",
};

/** A bounded table, with its frame's borders, fits in the viewport. */
export const BoundedInTheViewport: Story = {
  tags: ["!dev", "!autodocs"],
  parameters: showCode({
    elements: ["DataViewsPagination", "DataViewsTable"],
    imports: [
      'import { virtualizeRows } from "@canonical/dataviews-lit/virtualization";',
    ],
    declarations: `// One descriptor serves any number of tables: each keeps its own
// viewport, measurements and focus.
const virtualization = virtualizeRows({ estimatedRowHeight: 24 });

${plainColumnsCode}`,
    query: "page=1&size=10000",
    render: `<ds-data-views-table
  .provider=\${provider}
  .columns=\${columns}
  .virtualization=\${virtualization}
  label="Machines"
></ds-data-views-table>
<ds-data-views-pagination
  .provider=\${provider}
  .sizes=\${[5, 10, 25]}
></ds-data-views-pagination>`,
  }),
  render: (args) =>
    renderWithPagination(args, useStoryProvider(tenThousand), {
      virtualization,
    }),
  play: async ({ canvasElement }) => {
    const table = await queryDeep(canvasElement).findByRole("table", {
      name: "Machines",
    });
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    await expect(
      table.parentElement?.getBoundingClientRect().height,
    ).toBeLessThanOrEqual(window.innerHeight + 0.5);
  },
};

/**
 * A border colour set on the table's element reaches every rule the table
 * draws. A component's own token is declared inside the shadow root, so the
 * page reaches it through the semantic token it is bound to.
 */
export const BorderColourFromTheRoot: Story = {
  tags: ["!dev", "!autodocs"],
  parameters: showCode({
    elements: ["DataViewsPagination", "DataViewsTable"],
    declarations: plainColumnsCode,
    query: "page=1&size=5",
    render: paginatedTableCode.replace(
      'label="Machines"',
      'label="Machines"\n  style="--color-border-muted: rgb(255, 0, 0)"',
    ),
  }),
  render: (args) =>
    renderWithPagination(args, useStoryProvider({ query: "page=1&size=5" }), {
      style: "--color-border-muted: rgb(255, 0, 0)",
    }),
  play: async ({ canvasElement }) => {
    const table = await queryDeep(canvasElement).findByRole("table", {
      name: "Machines",
    });
    const header = table.querySelector(":scope > .header");
    if (header === null) {
      throw new Error("expected the header row group");
    }
    await expect(getComputedStyle(header).borderBlockEndColor).toBe(
      "rgb(255, 0, 0)",
    );
  },
};

/**
 * A bounded table whose caller asks for more than the screen: it gets it.
 * The maximum goes on the table's part, since the element's own can only cap
 * what is inside it.
 */
export const CallerMaximumWins: Story = {
  tags: ["!dev", "!autodocs"],
  parameters: showCode({
    elements: ["DataViewsPagination", "DataViewsTable"],
    imports: [
      'import { virtualizeRows } from "@canonical/dataviews-lit/virtualization";',
    ],
    declarations: `// One descriptor serves any number of tables: each keeps its own
// viewport, measurements and focus.
const virtualization = virtualizeRows({ estimatedRowHeight: 24 });

${plainColumnsCode}`,
    query: "page=1&size=10000",
    render: `<style>
  ds-data-views-table::part(table) {
    max-block-size: 150svh;
  }
</style>
<ds-data-views-table
  .provider=\${provider}
  .columns=\${columns}
  .virtualization=\${virtualization}
  label="Machines"
></ds-data-views-table>
<ds-data-views-pagination
  .provider=\${provider}
  .sizes=\${[5, 10, 25]}
></ds-data-views-pagination>`,
  }),
  render: (args) =>
    renderWithPagination(args, useStoryProvider(tenThousand), {
      virtualization,
      maxBlockSize: "150svh",
    }),
  play: async ({ canvasElement }) => {
    const table = await queryDeep(canvasElement).findByRole("table", {
      name: "Machines",
    });
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    await expect(
      Math.abs(table.getBoundingClientRect().height - 1.5 * window.innerHeight),
    ).toBeLessThanOrEqual(2);
  },
};

/**
 * Sortable: a column marked `sortable` makes its heading a control that
 * sorts by it. Nothing is sorted yet, so no heading claims a sort.
 * Activating a heading sorts by that column alone and cycles ascending,
 * then descending, then back to the source's own order. Shift with a click,
 * Enter or Space adds the column as a further term instead.
 *
 * Without scripting each sortable heading is a link to that next ordering,
 * from the first page. Region and Owner are not sortable, so they offer
 * nothing to activate.
 */
export const Sortable: Story = {
  parameters: showCode({
    elements: TABLE,
    declarations: sortableColumnsCode,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const host = await canvas.findByRole("columnheader", { name: "Host" });
    await expect(host).not.toHaveAttribute("aria-sort");
    const hostSort = within(host).getByRole("button", { name: "Host" });
    await userEvent.click(hostSort);
    await waitFor(() => expect(host).toHaveAttribute("aria-sort", "ascending"));
    await userEvent.click(hostSort);
    await waitFor(() =>
      expect(host).toHaveAttribute("aria-sort", "descending"),
    );
    // A third press returns to the source's own order, leaving the story at rest.
    await userEvent.click(hostSort);
    await waitFor(() => expect(host).not.toHaveAttribute("aria-sort"));
  },
};

/**
 * Sorted ascending: the Status heading reads `ascending`, and the rows fall
 * into running, failed and pending order, the order the collection declares
 * the status options in, while machines of one status keep the source's
 * order among themselves.
 */
export const SortedAscending: Story = {
  name: "Sorted ascending",
  parameters: showCode({
    elements: TABLE,
    declarations: sortableColumnsCode,
    prepare: `provider.store.query.setSort([{ field: "status", direction: "asc" }]);`,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns, { prepare: sortByStatus }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole("columnheader", { name: "Status" }),
      ).toHaveAttribute("aria-sort", "ascending"),
    );
    // The chevron repeats the order for the eye; an unsorted heading's sort
    // control shows none.
    await expect(
      canvas.getByRole("columnheader", { name: "Status" }).querySelector("use"),
    ).toHaveAttribute("href", expect.stringMatching(/#chevron-up$/));
    await expect(
      canvas.getByRole("button", { name: "Host" }).querySelector("svg"),
    ).toBeNull();
    await waitFor(() =>
      expect(
        canvas
          .getAllByRole("row")
          .slice(1)
          .map((row) => within(row).getAllByRole("cell").at(0)?.textContent),
      ).toEqual(
        [
          "alder",
          "cedar",
          "elm",
          "gum",
          "ironwood",
          "karri",
          "birch",
          "fir",
          "juniper",
          "dogwood",
          "hazel",
          "larch",
        ].map((host) => `${host}.example.com`),
      ),
    );
  },
};

/**
 * Sorted descending: the Cores heading reads `descending`, largest machine
 * first. Activating it once more clears the order rather than starting over
 * at ascending.
 */
export const SortedDescending: Story = {
  name: "Sorted descending",
  parameters: showCode({
    elements: TABLE,
    declarations: sortableColumnsCode,
    prepare: `provider.store.query.setSort([{ field: "cores", direction: "desc" }]);`,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns, { prepare: sortByCoresDescending }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole("columnheader", { name: "Cores" }),
      ).toHaveAttribute("aria-sort", "descending"),
    );
    await expect(
      canvas.getByRole("columnheader", { name: "Cores" }).querySelector("use"),
    ).toHaveAttribute("href", expect.stringMatching(/#chevron-down$/));
    await waitFor(() =>
      expect(canvas.getAllByRole("cell").at(0)).toHaveTextContent(
        "ironwood.example.com",
      ),
    );
  },
};

/**
 * Sort limited to one term: this source orders by a single term. Sort by
 * a heading, then Shift-activate another: the ordering stays as it was, and
 * the second heading says why below it while focus is in that heading or
 * its menu, and until the ordering changes. Activating a heading without
 * Shift still sorts by that column alone.
 */
export const SortLimitedToOneTerm: Story = {
  name: "Sort limited to one term",
  parameters: showCode({
    elements: TABLE,
    declarations: `// The source's capabilities declare \`sort.terms: 1\`.
const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true, resizable: true },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`,
    provider: "source: machinesApi,",
    render: tableCode,
  }),
  render: renderMachines(declareResizable(sortableColumnList, ["status"]), {
    source: createOneTermSource,
  }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const hostSort = await canvas.findByRole("button", { name: "Host" });
    const host = canvas.getByRole("columnheader", { name: "Host" });
    await userEvent.click(hostSort);
    const status = canvas.getByRole("columnheader", { name: "Status" });
    within(status).getByRole("button", { name: "Status" }).focus();
    // One call, so Shift is still held when Enter activates the button.
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    const refusal = "Sort unchanged: this source orders by at most 1 term.";
    await expect(await within(status).findByText(refusal)).toBeInTheDocument();
    await expect(host).toHaveAttribute("aria-sort", "ascending");
    // Two more presses return to the source's order, leaving the story at rest.
    await userEvent.click(hostSort);
    await userEvent.click(hostSort);
    await waitFor(() => expect(host).not.toHaveAttribute("aria-sort"));
    await waitFor(() =>
      expect(within(status).queryByText(refusal)).not.toBeInTheDocument(),
    );
  },
};

/**
 * Sort the story's provider by status, then cores, before it is drawn.
 *
 * @note Impure: sets the provider's ordering.
 */
const sortByStatusThenCores = (provider: MachineProvider): void => {
  provider.store.query.setSort([
    { field: "status", direction: "asc" },
    { field: "cores", direction: "desc" },
  ]);
};

/**
 * Sorted by two terms: running, failed and pending machines, and the
 * largest first within each status. Each sorted heading shows its place as
 * a numeral and states it, so Cores reads "descending, 2nd of 2", while only
 * Status, the first term, reports the sort through `aria-sort`: exactly one
 * heading ever claims it.
 */
export const SortedByTwoTerms: Story = {
  name: "Sorted by two terms",
  parameters: showCode({
    elements: TABLE,
    declarations: sortableColumnsCode,
    prepare: `provider.store.query.setSort([
  { field: "status", direction: "asc" },
  { field: "cores", direction: "desc" },
]);`,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns, { prepare: sortByStatusThenCores }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole("columnheader", { name: "Status" }),
      ).toHaveAttribute("aria-sort", "ascending"),
    );
    await expect(
      canvas.getByRole("columnheader", { name: "Cores" }),
    ).not.toHaveAttribute("aria-sort");
    await expect(
      canvas.getByRole("button", { name: "Cores" }),
    ).toHaveAccessibleDescription("descending, 2nd of 2");
  },
};

/**
 * Default ordering: this source documents that its pages come by host when
 * a query states no term, so the Host heading shows that order and reports
 * it: rows a source orders are never shown as unsorted. The first activation
 * of Host is still ascending, as a term of the reader's own; clearing it
 * returns to this.
 */
export const DefaultOrdering: Story = {
  name: "Default ordering",
  parameters: showCode({
    elements: TABLE,
    declarations: `// The source's capabilities declare
// \`sort.default: [{ field: "name", direction: "asc" }]\`.
${sortableColumnsCode}`,
    provider: "source: machinesApi,",
    render: tableCode,
  }),
  render: renderMachines(sortableColumns, {
    source: () =>
      createMachineSource({
        defaultSort: [{ field: "name", direction: "asc" }],
      }),
  }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole("columnheader", { name: "Host" }),
      ).toHaveAttribute("aria-sort", "ascending"),
    );
    await expect(
      canvas.getByRole("button", { name: "Host" }),
    ).toHaveAccessibleDescription("ascending");
  },
};

/**
 * Selectable: a leading 32px column of the design system's checkboxes,
 * backed by the provider's selection. The column's width is the stylesheet's,
 * and the data columns share what it leaves. Each checkbox is named after its
 * record (`Select alder.example.com`) rather than its position, and each row
 * reports `aria-selected` from the same channel its checkbox reads, so the
 * two cannot disagree. A selected row takes the information tint.
 */
export const Selectable: Story = {
  parameters: showCode({
    elements: TABLE,
    declarations: `${plainColumnsCode}

${nameMachineCode}`,
    render: selectableTableCode,
  }),
  args: { selectable: true },
  render: renderMachines(plainColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await canvas.findByRole("checkbox", {
      name: "Select all displayed machines",
    });
    // The select-all header leads the row: the stylesheet's track, from the
    // design's 32px dimension token.
    const [selection, ...columns] = canvas.getAllByRole("columnheader");
    await expect(selection === undefined ? null : measureWidth(selection)).toBe(
      32,
    );
    // The data columns share exactly what that track leaves.
    const shared = columns.reduce(
      (total, column) => total + column.getBoundingClientRect().width,
      0,
    );
    await expect(
      Math.abs(32 + shared - canvas.getByRole("table").clientWidth),
    ).toBeLessThanOrEqual(1);
  },
};

/**
 * Select all acts on displayed rows: it governs the page, not the
 * collection. The window shows five machines; two are selected: birch, which
 * is on this page, and ironwood, which is not. The header checkbox is
 * therefore mixed: one of the five rows it governs is selected.
 *
 * Checking it selects the five displayed machines and leaves ironwood
 * selected; unchecking it then removes those five and still leaves ironwood
 * alone. It never reaches a row the reader cannot see.
 */
export const SelectAllActsOnDisplayedRows: Story = {
  name: "Select all acts on displayed rows",
  parameters: showCode({
    elements: TABLE,
    declarations: `${plainColumnsCode}

${nameMachineCode}`,
    query: "page=1&size=5",
    prepare: `provider.store.selection.add(["m-02", "m-09"]);`,
    render: selectableTableCode,
  }),
  args: { selectable: true },
  render: renderMachines(plainColumns, {
    query: "page=1&size=5",
    prepare: selectOnAndOffThePage,
  }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByRole("checkbox", { name: "Select birch.example.com" }),
    ).toBeChecked();
    await expect(
      canvas.getByRole("checkbox", { name: "Select all displayed machines" }),
    ).toBePartiallyChecked();
  },
};

/** The host heads each row, each column headed by its field's label. */
const headedColumns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", rowHeader: true },
    { field: "status" },
    { field: "cores" },
  ],
});

/**
 * A row header: the host's cell is a `th scope="row"` that names its row,
 * and the row's checkbox is named by it.
 */
export const RowHeader: Story = {
  name: "Row header",
  parameters: showCode({
    elements: TABLE,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", rowHeader: true },
    { field: "status" },
    { field: "cores" },
  ],
});`,
    query: "page=1&size=5",
    render: `<ds-data-views-table
  .provider=\${provider}
  .columns=\${columns}
  label="Machines"
  selectable
></ds-data-views-table>`,
  }),
  args: { selectable: true },
  render: (args) =>
    html`<ds-data-views-table
      label=${args.label}
      ?selectable=${args.selectable === true}
      .provider=${useStoryProvider({ query: "page=1&size=5" })}
      .columns=${headedColumns}
      .messages=${args.messages}
    ></ds-data-views-table>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const [header] = await canvas.findAllByRole("rowheader");
    await expect(header).toHaveAttribute("scope", "row");
    const name = header?.textContent ?? "";
    await expect(canvas.getByRole("row", { name })).toBeInTheDocument();
    await expect(
      canvas.getByRole("checkbox", { name: `Select ${name}` }),
    ).toBeInTheDocument();
  },
};

/**
 * Fixed and flexible columns: each heading states its rule under its name,
 * and the widths follow from those rules in two steps. First the reserved
 * widths: Status and Cores keep their fixed 112 and 80, and the flexible
 * columns take their minimums: 160, 96 and 96. That is 544 of the 766
 * pixels inside the frame. Then the 222 left over are shared by weight, two
 * to one to one: Host would gain 111, Region and Owner 55.5 each. Region
 * reaches its 144 maximum first and hands its extra 7.5 back, split the same
 * two to one, so Host ends at 276, Region at 144 and Owner at 154. No
 * column is ever squeezed below its minimum to make room.
 */
export const FixedAndFlexibleColumns: Story = {
  name: "Fixed and flexible columns",
  parameters: showCode({
    elements: TABLE,
    declarations: sizedColumnsCode,
    render: spellFramedTableCode("48rem"),
  }),
  decorators: [withFrame("48rem")],
  render: renderMachines(sizedColumns),
};

/**
 * Horizontal scroll: in a frame narrower than the columns' minimum widths
 * added together, the table scrolls sideways rather than compressing,
 * hiding or wrapping a column. Every column sits at its minimum or fixed
 * width, and the row fills and the header's background still span every
 * column when scrolled.
 */
export const HorizontalScroll: Story = {
  name: "Horizontal scroll",
  parameters: showCode({
    elements: TABLE,
    declarations: sizedColumnsCode,
    render: spellFramedTableCode("24rem"),
  }),
  decorators: [withFrame("24rem")],
  render: renderMachines(sizedColumns),
};

/** The sized columns, with Host, Region and Owner marked resizable. */
const resizableColumns = declareResizable(plainSizedColumnList, [
  "name",
  "region",
  "owner",
]);

/** The code a resizable table's stories show. */
const resizableCode = showCode({
  elements: TABLE,
  declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "flex", weight: 2, minPx: 160 }, resizable: true },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "region", header: "Region", sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 }, resizable: true },
    { field: "cores", header: "Cores", sizing: { kind: "fixed", px: 80 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 }, resizable: true },
  ],
});`,
  render: tableCode,
});

/**
 * Resizable: Host and Region carry a resize control at their trailing edge.
 * Drag it to set the column's width; the preview is live and nothing is
 * committed until the pointer is released.
 *
 * Resizing never needs a pointer. Tab to the control, a focusable separator
 * named after its column that reports its width and bounds, and the left
 * and right arrow keys step the edge. Escape abandons a drag in progress and
 * restores the width it started from. A width the reader sets is kept: it is
 * never quietly shrunk to suit the viewport afterwards.
 *
 * Owner is marked resizable too, but it is the last column: its trailing
 * edge is the table's own edge, with nothing beyond it to resize against,
 * so it has no control and takes whatever width the others leave.
 */
export const Resizable: Story = {
  parameters: resizableCode,
  decorators: [withFrame("48rem")],
  render: renderMachines(resizableColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const controls = await canvas.findAllByRole("separator");
    await expect(controls).toHaveLength(2);
    await expect(canvas.queryByRole("separator", { name: /^Owner/ })).toBe(
      null,
    );
  },
};

/**
 * Mixed resizable columns: Host and Region are marked `resizable` and offer
 * a control; Status, Cores and Owner are not, so their edges carry none. A
 * control appears exactly where a column may be resized, and nowhere else.
 */
export const MixedResizableColumns: Story = {
  name: "Mixed resizable columns",
  parameters: showCode({
    elements: TABLE,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", resizable: true },
    { field: "status", header: "Status" },
    { field: "region", header: "Region", resizable: true },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`,
    render: tableCode,
  }),
  decorators: [withFrame("48rem")],
  render: renderMachines(declareResizable(plainColumnList, ["name", "region"])),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await canvas.findByRole("separator", { name: "Host" });
    await expect(
      canvas.getByRole("separator", { name: "Region" }),
    ).toBeInTheDocument();
    for (const name of ["Status", "Cores", "Owner"]) {
      await expect(canvas.queryByRole("separator", { name })).toBeNull();
    }
  },
};

const PLACING_HINT =
  "Click or tap in the header row where the Host column should end. Press the edge again or Escape to cancel.";

/** Press the pointer on the middle of a column's edge, and say where it is. */
const pressEdge = async (edge: HTMLElement): Promise<DOMRect> => {
  const box = edge.getBoundingClientRect();
  await userEvent.pointer({
    keys: "[MouseLeft]",
    target: edge,
    coords: {
      clientX: box.left + box.width / 2,
      clientY: box.top + box.height / 2,
    },
  });
  return box;
};

/**
 * Resize without dragging: a press on a column's edge that does not travel
 * starts placing it, and the next press in the header row says where the
 * column should end. The edge takes the focus colour and a hint shows under
 * the heading until then; a press on the edge again, a press outside the
 * header row, Escape or leaving the column cancels with nothing changed.
 * Host has been pressed once, then pressed again where it should end.
 */
export const ResizeWithoutDragging: Story = {
  name: "Resize without dragging",
  parameters: resizableCode,
  decorators: [withFrame("48rem")],
  render: renderMachines(resizableColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    const before = Number(host.getAttribute("aria-valuenow"));
    const edge = await pressEdge(host);
    await waitFor(() =>
      expect(host.parentElement).toHaveAttribute("data-mode", "placing"),
    );
    await expect(host).toHaveAccessibleDescription(PLACING_HINT);
    const status = canvas.getByRole("columnheader", { name: "Status" });
    await userEvent.pointer({
      keys: "[MouseLeft]",
      target: status,
      coords: {
        clientX: edge.right + 40,
        clientY: edge.top + edge.height / 2,
      },
    });
    await waitFor(() =>
      expect(host.parentElement).not.toHaveAttribute("data-mode"),
    );
    await expect(Number(host.getAttribute("aria-valuenow"))).toBeGreaterThan(
      before,
    );
  },
};

/**
 * The state between the two presses: the Host column's edge is being
 * placed, so its hairline is a focused one and the hint below the heading
 * says where to press and how to cancel. The story ends there.
 */
export const PlacingAColumnsEdge: Story = {
  name: "Placing a column's edge",
  parameters: resizableCode,
  decorators: [withFrame("48rem")],
  render: renderMachines(resizableColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    await pressEdge(host);
    await waitFor(() =>
      expect(host.parentElement).toHaveAttribute("data-mode", "placing"),
    );
    await expect(host).toHaveAccessibleDescription(PLACING_HINT);
    // The hint the handle is described by is drawn, not only read: it is
    // looked for in the handle's own shadow root, where ids are resolved.
    const root = host.getRootNode() as ShadowRoot;
    const hint = root.getElementById(
      host.getAttribute("aria-describedby") ?? "",
    );
    await expect(hint).toBeVisible();
  },
};

const boundedColumns = createColumns({
  collection: machineCollection,
  columns: [
    {
      field: "name",
      header: renderRuledHeader("Host", "resizable · 120–320"),
      sizing: { kind: "flex", weight: 1, minPx: 120, maxPx: 320 },
      resizable: true,
    },
    {
      field: "region",
      header: renderRuledHeader("Region", "resizable · 96–160"),
      sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 160 },
      resizable: true,
    },
    {
      field: "status",
      header: renderRuledHeader("Status", "fixed 112"),
      sizing: { kind: "fixed", px: 112 },
    },
    {
      field: "owner",
      header: renderRuledHeader("Owner", "takes the rest"),
      sizing: { kind: "flex", weight: 1, minPx: 96 },
    },
  ],
});

/**
 * Resize within bounds: a resize stops at the column's declared minimum and
 * maximum, by pointer or by keyboard, however many times the column has been
 * resized before. Host starts between its bounds and has been stepped right
 * twenty times, stopping at its 320 maximum; Region starts at its 160
 * maximum and has been stepped left ten times, stopping at its 96 minimum.
 * Each control reports its bounds. Owner, the last column, takes whatever
 * width is left.
 */
export const ResizeWithinBounds: Story = {
  name: "Resize within bounds",
  parameters: showCode({
    elements: TABLE,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "flex", weight: 1, minPx: 120, maxPx: 320 }, resizable: true },
    { field: "region", header: "Region", sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 160 }, resizable: true },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 } },
  ],
});`,
    render: spellFramedTableCode("48rem"),
  }),
  decorators: [withFrame("48rem")],
  render: renderMachines(boundedColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    const region = canvas.getByRole("separator", { name: /^Region/ });
    await expect(Number(host.getAttribute("aria-valuenow"))).toBeLessThan(320);
    await press(host, "ArrowRight", 20);
    await waitFor(() => expect(host).toHaveAttribute("aria-valuenow", "320"));
    await expect(host).toHaveAttribute("aria-valuemax", "320");
    await press(region, "ArrowLeft", 10);
    await waitFor(() => expect(region).toHaveAttribute("aria-valuenow", "96"));
    await expect(region).toHaveAttribute("aria-valuemin", "96");
  },
};

/**
 * Resize past the container: at first every column fits, with a little to
 * spare. Host has then been stepped right twenty-five times, far past the
 * room the frame has. Nothing is squeezed below its minimum, since the
 * flexible columns fall back to theirs, and the table scrolls sideways
 * instead, keeping Host's edge in view so the control being moved never
 * slips under the table's own edge. The last column keeps its minimum once
 * the table scrolls.
 */
export const ResizePastTheContainer: Story = {
  name: "Resize past the container",
  parameters: showCode({
    elements: TABLE,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "flex", weight: 2, minPx: 160 }, resizable: true },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "region", header: "Region", sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 }, resizable: true },
    { field: "cores", header: "Cores", sizing: { kind: "fixed", px: 80 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 } },
  ],
});`,
    render: spellFramedTableCode("36rem"),
  }),
  decorators: [withFrame("36rem")],
  render: renderMachines(declareResizable(sizedColumnList, ["name", "region"])),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const table = await canvas.findByRole("table");
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    await expect(table.scrollWidth).toBeLessThanOrEqual(table.clientWidth);
    await press(host, "ArrowRight", 25);
    await waitFor(() =>
      expect(table.scrollWidth).toBeGreaterThan(table.clientWidth),
    );
    await waitFor(() => expect(table.scrollLeft).toBeGreaterThan(0));
    const view = table.getBoundingClientRect();
    const edge = host.getBoundingClientRect();
    const start = view.left + table.clientLeft;
    await expect(edge.left).toBeGreaterThanOrEqual(start - 0.5);
    await expect(edge.right).toBeLessThanOrEqual(
      start + table.clientWidth + 0.5,
    );
    await expect(
      measureWidth(canvas.getByRole("columnheader", { name: /^Owner/ })),
    ).toBe(96);
  },
};

const fixedColumns = createColumns({
  collection: machineCollection,
  columns: [
    {
      field: "name",
      header: renderRuledHeader("Host", "resizable · fixed 200"),
      sizing: { kind: "fixed", px: 200 },
      resizable: true,
    },
    {
      field: "status",
      header: renderRuledHeader("Status", "fixed 112"),
      sizing: { kind: "fixed", px: 112 },
    },
    {
      field: "owner",
      header: renderRuledHeader("Owner", "fixed 120"),
      sizing: { kind: "fixed", px: 120 },
    },
  ],
});

/**
 * Space after fixed columns: every column here is fixed, and together they
 * are narrower than the frame. Each keeps its declared width, Owner its 120,
 * and the space past the last is the table's, left empty rather than
 * stretching a column past its declaration. A flexible last column would
 * take it, up to its own maximum.
 */
export const SpaceAfterFixedColumns: Story = {
  name: "Space after fixed columns",
  parameters: showCode({
    elements: TABLE,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "fixed", px: 200 }, resizable: true },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "owner", header: "Owner", sizing: { kind: "fixed", px: 120 } },
  ],
});`,
    render: spellFramedTableCode("48rem"),
  }),
  decorators: [withFrame("48rem")],
  render: renderMachines(fixedColumns),
  play: async ({ canvasElement }) => {
    await expect(
      measureWidth(
        await queryDeep(canvasElement).findByRole("columnheader", {
          name: /^Owner/,
        }),
      ),
    ).toBe(120);
  },
};

const statusDisplay = {
  running: {
    label: "Running",
    icon: "success",
    tone: "var(--color-icon-success)",
  },
  failed: {
    label: "Failed",
    icon: "error",
    tone: "var(--color-icon-destructive)",
  },
  pending: {
    label: "Pending",
    icon: "queued",
    tone: "var(--color-icon-muted)",
  },
} as const;

/** A status as a coloured marker and a label. */
const renderStatusCell = (status: Machine["status"]): TemplateResult => {
  const { label, icon, tone } = statusDisplay[status];
  return html`<span
    ><span style=${`color: ${tone}`}
      ><svg class="ds icon" viewBox="0 0 16 16" aria-hidden="true">
        <use href=${`/icons/${icon}.svg#${icon}`}></use>
      </svg> </span
    >${label}</span
  >`;
};

/** The plain columns, the Status column drawn by its own cell. */
const statusColumns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    {
      field: "status",
      header: "Status",
      cell: ({ value }) => renderStatusCell(value),
    },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});

/**
 * Custom cell renderer: the Status column supplies its own `cell`, a
 * function handed its typed value and record, which draws a marker in the
 * status icon colours beside the label. Every other column keeps the default
 * text. One column gets exceptional content without the page writing any
 * other header, row or cell.
 */
export const CustomCellRenderer: Story = {
  name: "Custom cell renderer",
  parameters: showCode({
    elements: TABLE,
    declarations: `const statusDisplay = {
  running: { label: "Running", icon: "success", tone: "var(--color-icon-success)" },
  failed: { label: "Failed", icon: "error", tone: "var(--color-icon-destructive)" },
  pending: { label: "Pending", icon: "queued", tone: "var(--color-icon-muted)" },
} as const;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    {
      field: "status",
      header: "Status",
      // Drawn in the table's shadow root, with the value typed by its field.
      cell: ({ value }) => {
        const { label, icon, tone } = statusDisplay[value];
        return html\`<span>
          <span style="color: \${tone}">
            <svg class="ds icon" viewBox="0 0 16 16" aria-hidden="true">
              <use href="/icons/\${icon}.svg#\${icon}"></use>
            </svg>
          </span>
          \${label}
        </span>\`;
      },
    },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`,
    render: tableCode,
  }),
  render: renderMachines(statusColumns),
};

/** The weight of a host's name: bold once its row is selected. */
const spellWeight = (isSelected: boolean): string =>
  isSelected
    ? "font-weight: var(--typography-text-primary-bold-font-weight)"
    : "";

const scopedColumns = createColumns({
  collection: machineCollection,
  columns: [
    {
      field: "name",
      header: "Host",
      cell: ({ value, record, selected }) =>
        html`<span style=${observe(selected, spellWeight)}
          >${value}<span style="color: var(--color-text-muted)"
            > (${record.owner})</span
          ></span
        >`,
    },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
  ],
});

/**
 * Cell handed its record: the Host cell is handed its typed record, and
 * shows the owner, a field no column displays. It follows its row's
 * selection through `selected`, a channel drawn with `observe`, to set the
 * host in bold once the row is selected. Selecting a row writes that one
 * place: no cell and no row is drawn again.
 */
export const CellHandedItsRecord: Story = {
  name: "Cell handed its record",
  parameters: showCode({
    names: ["createColumns", "observe"],
    elements: TABLE,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    {
      field: "name",
      header: "Host",
      cell: ({ value, record, selected }) =>
        html\`<span
          style=\${observe(selected, (isSelected) =>
            isSelected
              ? "font-weight: var(--typography-text-primary-bold-font-weight)"
              : "",
          )}
        >
          \${value}
          <span style="color: var(--color-text-muted)">(\${record.owner})</span>
        </span>\`,
    },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
  ],
});

${nameMachineCode}`,
    render: selectableTableCode,
  }),
  args: { selectable: true },
  render: renderMachines(scopedColumns),
};

/**
 * Loading: the source has been asked and never answers, so the story stays
 * in this state for good. The table says it is loading and reports
 * `aria-busy`, and it does not claim the collection is empty: it does not
 * know yet.
 */
export const Loading: Story = {
  parameters: showCode({
    elements: TABLE,
    declarations: `// Shown while the source has not answered its first request.
${plainColumnsCode}`,
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { source: createPendingSource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(await canvas.findByText("Loading…")).toBeInTheDocument();
    await expect(canvas.getByRole("table")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  },
};

/**
 * Failed: the first request failed, so there are no rows to keep. The table
 * shows the source's own reason in the error text colour. A read that fails
 * is never reported as an empty collection or as a query that matched
 * nothing.
 */
export const Failed: Story = {
  parameters: showCode({
    elements: TABLE,
    declarations: `// Shown when the source's first request fails, with the reason it gives.
${plainColumnsCode}`,
    provider: "source: machinesApi,",
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { source: createFailingSource }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      await canvas.findByText(
        "These machines could not be loaded: the machine inventory could not be reached.",
      ),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("table")).toHaveAttribute(
      "aria-busy",
      "false",
    );
  },
};

/**
 * No access: the source answered that the reader may not see these rows.
 * Every row, count and facet is withdrawn, the status says so without the
 * server's words, and nothing is in the error colour, since nothing
 * malfunctioned. A change of filter or search asks again.
 */
export const NoAccess: Story = {
  name: "No access",
  parameters: showCode({
    elements: TABLE,
    declarations: `// Shown when the source answers that the reader may not see these rows.
${plainColumnsCode}`,
    provider: "source: machinesApi,",
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { source: createForbiddingSource }),
  play: async ({ canvasElement }) => {
    const status = await queryDeep(canvasElement).findByText(
      "You do not have permission to see these machines.",
    );
    await expect(status.closest("[data-status]")).toHaveAttribute(
      "data-status",
      "no-access",
    );
  },
};

/**
 * Empty collection: the source answered, with no filter or search applied,
 * and has nothing in it. This is a different message from a query that
 * matched nothing: there is nothing here to find.
 */
export const EmptyCollection: Story = {
  name: "Empty collection",
  parameters: showCode({
    elements: TABLE,
    declarations: `// Shown when the source answers an unfiltered query with no rows.
${plainColumnsCode}`,
    provider: "source: machinesApi,",
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { source: createEmptySource }),
  play: async ({ canvasElement }) => {
    await expect(
      await queryDeep(canvasElement).findByText("There is nothing here yet."),
    ).toBeInTheDocument();
  },
};

/**
 * No match: the collection has machines, but the search for `quartz`
 * matches none of their hosts or owners. The table says the query matched
 * nothing, which tells the reader to change the query rather than that the
 * collection is empty.
 */
export const NoMatch: Story = {
  name: "No match",
  parameters: showCode({
    elements: TABLE,
    declarations: plainColumnsCode,
    prepare: `provider.store.query.setSearch("quartz");`,
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { prepare: searchForNothing }),
  play: async ({ canvasElement }) => {
    await expect(
      await queryDeep(canvasElement).findByText(
        "No machines match this query.",
      ),
    ).toBeInTheDocument();
  },
};

/**
 * Long values: a note too long for its column is cut with an ellipsis on one
 * line instead of wrapping the row taller or widening the track the solver
 * sized. The full value is still the cell's text, so it is what assistive
 * technology reads and what a copy selects.
 */
export const LongValues: Story = {
  name: "Long values",
  parameters: showCode({
    elements: TABLE,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "fixed", px: 176 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 96 } },
    {
      id: "note",
      header: "Note",
      cell: ({ record }) => record.note,
      sizing: { kind: "flex", weight: 1, minPx: 160 },
    },
  ],
});`,
    render: spellFramedTableCode("40rem"),
  }),
  decorators: [withFrame("40rem")],
  render: renderMachines(
    createColumns({
      collection: machineCollection,
      columns: [
        { field: "name", header: "Host", sizing: { kind: "fixed", px: 176 } },
        {
          field: "status",
          header: "Status",
          sizing: { kind: "fixed", px: 96 },
        },
        {
          id: "note",
          header: "Note",
          cell: ({ record }) => record.note,
          sizing: { kind: "flex", weight: 1, minPx: 160 },
        },
      ],
    }),
  ),
};

/** A virtualized story's render: its args, virtualized, over ten thousand machines. */
const renderVirtualized =
  (columns: DeclaredColumns<Machine>): NonNullable<Story["render"]> =>
  (args) =>
    renderTable(args, useStoryProvider(tenThousand), columns, readHostName, {
      virtualization,
      maxBlockSize: "24rem",
    });

/**
 * A virtualized story's consumer code: the table, virtualized, capped, over
 * a provider whose window holds every one of ten thousand machines.
 */
const showVirtualizedCode = (
  columns: string,
  names: readonly string[] = ["createColumns"],
): NonNullable<Story["parameters"]> =>
  showCode({
    names,
    elements: TABLE,
    imports: [
      'import { virtualizeRows } from "@canonical/dataviews-lit/virtualization";',
    ],
    declarations: `// One descriptor serves any number of tables: each keeps its own
// viewport, measurements and focus.
const virtualization = virtualizeRows({ estimatedRowHeight: 24 });

${nameMachineCode}

${columns}`,
    query: "page=1&size=10000",
    render: `<style>
  ds-data-views-table::part(table) {
    max-block-size: 24rem;
  }
</style>
<ds-data-views-table
  label="Machines"
  selectable
  .provider=\${provider}
  .columns=\${columns}
  .getRowLabel=\${nameMachine}
  .virtualization=\${virtualization}
></ds-data-views-table>`,
  });

/** The logical positions of the rows mounted right now. */
const listMountedPositions = (table: HTMLElement): number[] =>
  [...table.querySelectorAll("tr")].map((row) =>
    Number(row.getAttribute("aria-rowindex")),
  );

/**
 * Virtualized: ten thousand machines in one window, and only the rows near the
 * viewport are mounted, a few dozen at a time, however far the table is
 * scrolled. The table is its own scroll viewport, here capped at 24rem, with
 * the header held above its rows.
 *
 * Every row still counts. The table reports ten thousand and one rows, the
 * header's included, and each mounted row its position among them, so a
 * screen reader never takes the last mounted row for the last row. Sorting,
 * selection and the header's select-all act on every row of the result
 * window, mounted or not.
 */
export const Virtualized: Story = {
  parameters: showVirtualizedCode(sortableColumnsCode),
  args: { selectable: true },
  render: renderVirtualized(sortableColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const table = await canvas.findByRole("table");
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    await waitFor(() =>
      expect(listMountedPositions(table).length).toBeLessThan(40),
    );
    table.scrollTop = table.scrollHeight;
    const last = await canvas.findByText("node-09999.example.com");
    await expect(last.closest("tr")).toHaveAttribute("aria-rowindex", "10001");
    await expect(listMountedPositions(table).length).toBeLessThan(40);
  },
};

/** A note that wraps onto as many lines as it needs. */
const renderWrappingNote = ({
  record,
}: {
  readonly record: Machine;
}): TemplateResult =>
  html`<span style="white-space: normal">${record.note}</span>`;

/**
 * Rows of different heights: each note wraps onto as many lines as it
 * needs, so a row runs from one line to three. The estimate only places a
 * row until it is mounted; then it is measured, and the space of the rows
 * around it follows. When a row above the viewport turns out taller than
 * its estimate, the view stays on the rows being read rather than jumping.
 */
export const VirtualizedVariableHeights: Story = {
  name: "Virtualized variable heights",
  parameters: showVirtualizedCode(
    `const renderWrappingNote = ({ record }: { record: Machine }) =>
  html\`<span style="white-space: normal">\${record.note}</span>\`;

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "fixed", px: 224 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 96 } },
    {
      id: "note",
      header: "Note",
      cell: renderWrappingNote,
      sizing: { kind: "flex", weight: 1, minPx: 160 },
    },
  ],
});`,
  ),
  args: { selectable: true },
  decorators: [withFrame("40rem")],
  render: renderVirtualized(
    createColumns({
      collection: machineCollection,
      columns: [
        { field: "name", header: "Host", sizing: { kind: "fixed", px: 224 } },
        {
          field: "status",
          header: "Status",
          sizing: { kind: "fixed", px: 96 },
        },
        {
          id: "note",
          header: "Note",
          cell: renderWrappingNote,
          sizing: { kind: "flex", weight: 1, minPx: 160 },
        },
      ],
    }),
  ),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const table = await canvas.findByRole("table");
    await canvas.findByText("node-00000.example.com");
    const body = table.querySelector(".ds.data-table-body");
    // The table's height is an estimate until its first rows are measured.
    await waitFor(() => expect(body).toHaveAttribute("aria-busy", "false"));
    table.scrollTop = table.scrollHeight / 2;
    await waitFor(() =>
      expect(Math.min(...listMountedPositions(table).slice(1))).toBeGreaterThan(
        1000,
      ),
    );
    const header = table.querySelector(":scope > .header");
    const listRows = () => [
      ...table.querySelectorAll(".ds.data-table-body > tr"),
    ];
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    /** The row index of the first row the header does not cover. */
    const readFirstVisible = () =>
      listRows()
        .find((row) => row.getBoundingClientRect().bottom > headerBottom)
        ?.getAttribute("aria-rowindex");
    const anchor = readFirstVisible();
    await expect(Number(anchor)).toBeGreaterThan(1000);
    // Busy until every mounted row is measured and the scroll corrected.
    await waitFor(() => expect(body).toHaveAttribute("aria-busy", "false"));
    // The view stays on the row being read.
    await expect(readFirstVisible()).toBe(anchor);
    // The mounted rows cover the viewport, with no blank band at either end.
    const mounted = listRows();
    await expect(
      mounted.at(0)?.getBoundingClientRect().top,
    ).toBeLessThanOrEqual(headerBottom);
    await expect(
      mounted.at(-1)?.getBoundingClientRect().bottom,
    ).toBeGreaterThanOrEqual(table.getBoundingClientRect().bottom - 1);
    await expect(
      new Set(
        mounted.map((row) => Math.round(row.getBoundingClientRect().height)),
      ).size,
    ).toBeGreaterThan(1);
  },
};

/**
 * Keeps focus: the first machine's checkbox has focus, and the table is
 * scrolled thousands of rows past it. Its row stays mounted, with a
 * neighbour on each side, so focus is never dropped and Tab or Shift+Tab
 * from it still reaches the rows beside it. Once focus leaves the table,
 * the row is let go.
 */
export const VirtualizedKeepsFocus: Story = {
  name: "Virtualized keeps focus",
  parameters: showVirtualizedCode(plainColumnsCode),
  args: { selectable: true },
  render: renderVirtualized(plainColumns),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const checkbox = await canvas.findByRole("checkbox", {
      name: "Select node-00000.example.com",
    });
    checkbox.focus();
    const table = canvas.getByRole("table");
    table.scrollTop = table.scrollHeight / 2;
    await waitFor(() =>
      expect(Math.max(...listMountedPositions(table))).toBeGreaterThan(4000),
    );
    await expect(checkbox).toBeInTheDocument();
    await expect(readFocus()).toBe(checkbox);
    await expect(checkbox.closest("tr")).toHaveAttribute("aria-rowindex", "2");
  },
};
