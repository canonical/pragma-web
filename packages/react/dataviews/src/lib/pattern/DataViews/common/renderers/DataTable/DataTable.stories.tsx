import { Icon } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  withAppScope,
  withFlexColumn,
  withFrame,
  withGridTrack,
  withHeldParts,
  withScrollingFrame,
} from "../../../../../../storybook/decorators/index.js";
import type {
  Machine,
  MachineFields,
  MachineProvider,
  MachineProviderConfig,
  SortableField,
} from "../../../../../../storybook/machines/index.js";
import {
  buildMachines,
  createEmptySource,
  createFailingSource,
  createForbiddingSource,
  createMachineSource,
  createOneTermSource,
  createPendingSource,
  machineCollection,
  readHostName,
  showConsumerCode,
  useMachineProvider,
} from "../../../../../../storybook/machines/index.js";
import pickStoryWords from "../../../../../../storybook/pickStoryWords.js";
import { holdDeferredParts } from "../../../../../../testing/index.js";
import type { DisplayFieldCellProps } from "../../../../../common/index.js";
import {
  useDataViewsCell,
  useDataViewsValue,
} from "../../../../../hooks/index.js";
import { PaginationBar } from "../../../../../subcomponent/PaginationBar/index.js";
import { virtualizeRows } from "../../../../../virtualization/index.js";
import Component from "./DataTable.js";
import {
  createColumns,
  type DataTableColumn,
  type DataTableProps,
} from "./index.js";

const meta = {
  title: "patterns/DataViews/Renderers/DataTable",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
  args: {
    label: "Machines",
  },
  // Each story supplies its own provider, columns and callbacks: they stay in
  // the API reference, but none of them is a value a control can edit.
  argTypes: {
    provider: { control: false },
    columns: { control: false },
    getRowLabel: { control: false },
    renderStatus: { control: false },
    virtualization: { control: false },
    footer: { control: false },
  },
} satisfies Meta<typeof Component>;

export default meta;
type Story = StoryObj<typeof Component>;

/** The table's own props, less the ones a story's collection supplies. */
type StoryTableProps = Omit<
  DataTableProps<MachineFields, Machine>,
  "provider" | "columns" | "getRowLabel"
>;

/** The table over a provider bound to the story's own source. */
function MachinesTable({
  columns,
  options,
  ...args
}: StoryTableProps & {
  readonly columns: readonly DataTableColumn<Machine>[];
  readonly options?: MachineProviderConfig | undefined;
}): ReactElement {
  const provider = useMachineProvider(options);
  return (
    <Component
      {...args}
      provider={provider}
      columns={columns}
      getRowLabel={readHostName}
    />
  );
}

/** A story's render: its args, over its own collection and columns. */
const renderMachines =
  (
    columns: readonly DataTableColumn<Machine>[],
    options?: MachineProviderConfig,
  ): NonNullable<Story["render"]> =>
  (args) => <MachinesTable {...args} columns={columns} options={options} />;

/** A heading that states its column's sizing rule under its name. */
const renderRuledHeader = (name: string, rule: string): ReactNode => (
  <>
    {name}
    <br />
    <span style={{ fontWeight: "var(--typography-text-primary-font-weight)" }}>
      {rule}
    </span>
  </>
);

const plainColumns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});

// Every sortable column below is built through this helper, whose type holds
// it to a field the fixture source orders by. A `sortable` column on any other
// field would draw a plain heading; no story shows one.
const declareSortableColumn = (field: SortableField, header: string) =>
  ({ field, header, sortable: true }) as const;

const sortableColumns = createColumns({
  collection: machineCollection,
  columns: [
    declareSortableColumn("name", "Host"),
    declareSortableColumn("status", "Status"),
    { field: "region", header: "Region" },
    declareSortableColumn("cores", "Cores"),
    { field: "owner", header: "Owner" },
  ],
});

const sizedColumns = createColumns({
  collection: machineCollection,
  columns: [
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
  ],
});

/** The sized columns under their plain headings. */
const plainSizedColumns: readonly DataTableColumn<Machine>[] = sizedColumns.map(
  (column) => ({
    ...column,
    header:
      plainColumns.find(({ id }) => id === column.id)?.header ?? column.header,
  }),
);

/** Mark the named columns resizable, leaving the rest as they are. */
const markResizable = (
  columns: readonly DataTableColumn<Machine>[],
  ids: readonly string[],
): readonly DataTableColumn<Machine>[] =>
  columns.map((column) =>
    ids.includes(column.id) ? { ...column, resizable: true } : column,
  );

const sortBy =
  (field: SortableField, direction: "asc" | "desc") =>
  (provider: MachineProvider): void => {
    provider.store.query.setSort([{ field, direction }]);
  };

const sortByStatus = sortBy("status", "asc");

const sortByCoresDescending = sortBy("cores", "desc");

const selectOnAndOffThePage = (provider: MachineProvider): void => {
  provider.store.visit.selection.add(["m-02", "m-09"]);
};

const searchForNothing = (provider: MachineProvider): void => {
  provider.store.query.setSearch("quartz");
};

/** What every table story imports from the package. */
const tableParts = ["DataTable", "createColumns"];

/** The table, as a story's consumer code renders it. */
const tableCode = `<DataTable provider={provider} columns={columns} label="Machines" />`;

/** The table with its selection column, named by host. */
const selectableTableCode = `<DataTable
  provider={provider}
  columns={columns}
  label="Machines"
  selectable
  getRowLabel={nameMachine}
/>`;

/** The machines module, with the record type a namer and a cell read. */
const typedMachineImports = `import { type Machine, machineCollection, machines } from "./machines.js";`;

/** The namer a selectable table reads, declared at module scope. */
const nameMachineCode = `const nameMachine = (machine: Machine) => machine.name;`;

/** The table inside a frame of the given width. */
const spellFramedTableCode = (
  width: string,
): string => `<div style={{ maxWidth: "${width}" }}>
  ${tableCode}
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

const oneTermColumnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true, resizable: true },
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: plainColumnsCode,
    render: tableCode,
  }),
  render: renderMachines(plainColumns),
};

/** The table with the pagination bar in its footer, five rows a page. */
function MachinesWithFooter({
  query = "page=1&size=5",
  options,
  ...args
}: StoryTableProps & {
  readonly query?: string;
  readonly options?: MachineProviderConfig;
}): ReactElement {
  const provider = useMachineProvider(options ?? { query });
  return (
    <Component
      {...args}
      provider={provider}
      columns={plainColumns}
      getRowLabel={readHostName}
      footer={
        <PaginationBar
          provider={provider}
          sizes={[5, 10, 25]}
          {...pickStoryWords(args)}
        />
      }
    />
  );
}

/** A box's edges and the widths of its block borders, in pixels. */
const measureBox = (element: Element) => {
  const { top, bottom } = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return {
    top,
    bottom,
    borderTop: Number.parseFloat(style.borderTopWidth),
    borderBottom: Number.parseFloat(style.borderBottomWidth),
  };
};

/** With a pagination footer: the bar passed as `footer`. */
export const WithPaginationFooter: Story = {
  parameters: showConsumerCode({
    parts: ["DataTable", "PaginationBar", "createColumns"],
    declarations: plainColumnsCode,
    query: "page=1&size=5",
    render: `<DataTable
  provider={provider}
  columns={columns}
  label="Machines"
  footer={<PaginationBar provider={provider} sizes={[5, 10, 25]} />}
/>`,
  }),
  render: (args) => <MachinesWithFooter {...args} />,
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    const bar = canvas.getByRole("navigation", { name: "Pagination" });
    await expect(within(table).queryByRole("navigation")).toBeNull();
    const frameElement = table.parentElement;
    const footerElement = bar.parentElement;
    if (frameElement === null || footerElement === null) {
      throw new Error("expected the frame and its footer");
    }
    const frame = measureBox(frameElement);
    const rows = measureBox(table);
    const footer = measureBox(footerElement);
    // No gap: the footer starts where the table ends.
    await expect(Math.abs(footer.top - rows.bottom)).toBeLessThanOrEqual(1);
    // One border: the frame's, with one rule between rows and footer.
    await expect(frame.borderTop).toBeGreaterThan(0);
    await expect(rows.borderTop + rows.borderBottom).toBe(0);
    await expect(footer.borderTop).toBeGreaterThan(0);
    await expect(measureBox(bar).borderTop).toBe(0);
  },
};

/** Renders nothing, as a footer part with nothing to show. */
function Nothing(): null {
  return null;
}

/** The table with a footer whose content renders nothing. */
function MachinesWithEmptyFooter(args: StoryTableProps): ReactElement {
  const provider = useMachineProvider({ query: "page=1&size=5" });
  return (
    <Component
      {...args}
      provider={provider}
      columns={plainColumns}
      getRowLabel={readHostName}
      footer={<Nothing />}
    />
  );
}

/** With an empty footer: content that renders nothing draws no rule. */
export const WithEmptyFooter: Story = {
  tags: ["!dev", "!autodocs"],
  render: (args) => <MachinesWithEmptyFooter {...args} />,
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    const frameElement = table.parentElement;
    if (frameElement === null) {
      throw new Error("expected the frame");
    }
    await expect(
      frameElement.querySelector(":scope > .footer"),
    ).not.toBeVisible();
    // The frame ends where the rows do, with its own border the only rule.
    const frame = measureBox(frameElement);
    const rows = measureBox(table);
    await expect(
      Math.abs(frame.bottom - frame.borderBottom - rows.bottom),
    ).toBeLessThan(0.5);
    // An empty footer covers nothing, so focus keeps no margin for it.
    const cell = table.querySelector("td");
    if (cell === null) {
      throw new Error("expected a cell");
    }
    await expect(getComputedStyle(cell).scrollMarginBlockEnd).toBe("0px");
  },
};

/** Footer in a scrolling frame: the footer holds to the frame's bottom. */
export const FooterInAScrollingFrame: Story = {
  tags: ["!dev", "!autodocs"],
  decorators: [withScrollingFrame("16rem")],
  render: (args) => <MachinesWithFooter {...args} query="page=1&size=25" />,
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    // Every machine on one page: twelve rows under the header.
    await waitFor(() =>
      expect(within(table).getAllByRole("row")).toHaveLength(13),
    );
    const footer = table.nextElementSibling;
    const scroller = table.parentElement?.parentElement;
    if (
      !(footer instanceof HTMLElement) ||
      !(scroller instanceof HTMLElement)
    ) {
      throw new Error("expected the footer and the scrolling frame");
    }
    await expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    await expect(
      Math.abs(
        footer.getBoundingClientRect().bottom -
          scroller.getBoundingClientRect().bottom,
      ),
    ).toBeLessThanOrEqual(1);
    // The table itself, a tab stop when nothing inside takes focus, keeps
    // the footer's reserve as its own scroll margin.
    await waitFor(() =>
      expect(getComputedStyle(table).scrollMarginBlockEnd).toBe(
        `${footer.getBoundingClientRect().height}px`,
      ),
    );
  },
};

/** A grid track narrower than the columns: the table, not the page, scrolls. */
export const InANarrowGrid: Story = {
  tags: ["!dev", "!autodocs"],
  decorators: [withGridTrack("20rem")],
  render: renderMachines(sizedColumns),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    const frame = table.parentElement;
    const track = frame?.parentElement;
    if (!(frame instanceof HTMLElement) || !(track instanceof HTMLElement)) {
      throw new Error("expected the frame in its grid");
    }
    await expect(
      Math.abs(
        frame.getBoundingClientRect().width -
          track.getBoundingClientRect().width,
      ),
    ).toBeLessThanOrEqual(1);
    await expect(table.scrollWidth).toBeGreaterThan(table.clientWidth);
  },
};

/** A column flex box shorter than the rows: the table, not the page, scrolls. */
export const InAShortFlexColumn: Story = {
  tags: ["!dev", "!autodocs"],
  decorators: [withFlexColumn("16rem")],
  render: renderMachines(plainColumns, { query: "page=1&size=25" }),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    // Every machine on one page: twelve rows under the header.
    await waitFor(() =>
      expect(within(table).getAllByRole("row")).toHaveLength(13),
    );
    const frame = table.parentElement;
    const column = frame?.parentElement;
    if (!(frame instanceof HTMLElement) || !(column instanceof HTMLElement)) {
      throw new Error("expected the frame in its column");
    }
    await expect(
      Math.abs(
        frame.getBoundingClientRect().height -
          column.getBoundingClientRect().height,
      ),
    ).toBeLessThanOrEqual(1);
    await expect(table.scrollHeight).toBeGreaterThan(table.clientHeight);
  },
};

/** A table in a tall grid track: the footer keeps to the frame's bottom. */
export const FooterInATallGrid: Story = {
  tags: ["!dev", "!autodocs"],
  decorators: [withGridTrack("40rem", "40rem")],
  render: (args) => <MachinesWithFooter {...args} />,
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    const frameElement = table.parentElement;
    const footerElement = table.nextElementSibling;
    if (frameElement === null || footerElement === null) {
      throw new Error("expected the frame and its footer");
    }
    const frame = measureBox(frameElement);
    await expect(
      Math.abs(
        footerElement.getBoundingClientRect().bottom -
          (frame.bottom - frame.borderBottom),
      ),
    ).toBeLessThanOrEqual(1);
  },
};

/** A bounded table with a footer: the two fit in the viewport together. */
export const BoundedWithFooter: Story = {
  tags: ["!dev", "!autodocs"],
  render: (args) => (
    <MachinesWithFooter
      {...args}
      options={tenThousand}
      virtualization={virtualization}
    />
  ),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    const frame = table.parentElement;
    const footer = table.nextElementSibling;
    if (frame === null || footer === null) {
      throw new Error("expected the frame and its footer");
    }
    // Once the footer is measured, the cap takes it and the frame's
    // borders off: the whole frame fits the viewport.
    await waitFor(() =>
      expect(frame.getBoundingClientRect().height).toBeLessThanOrEqual(
        window.innerHeight + 0.5,
      ),
    );
    frame.scrollIntoView({ block: "start" });
    await expect(footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      window.innerHeight + 1,
    );
    // The footer starts where the rows end: it covers none of them.
    await expect(
      Math.abs(
        table.getBoundingClientRect().bottom -
          footer.getBoundingClientRect().top,
      ),
    ).toBeLessThanOrEqual(1);
  },
};

/**
 * A row control under the stuck footer takes focus, and must end above
 * the footer, however tall the footer has grown.
 */
const playFocusClearsTheFooter: NonNullable<Story["play"]> = async ({
  canvas,
}) => {
  const table = await canvas.findByRole("table", { name: "Machines" });
  await waitFor(() =>
    expect(within(table).getAllByRole("row")).toHaveLength(13),
  );
  const footer = table.nextElementSibling;
  const scroller = table.parentElement?.parentElement;
  if (!(footer instanceof HTMLElement) || !(scroller instanceof HTMLElement)) {
    throw new Error("expected the footer and the scrolling frame");
  }
  // The first row the stuck footer covers or hides below it.
  const footerTop = footer.getBoundingClientRect().top;
  const target = within(table)
    .getAllByRole("checkbox")
    .find((box) => box.getBoundingClientRect().bottom > footerTop);
  if (target === undefined) {
    throw new Error("expected a row beneath the footer");
  }
  // Scroll so the target sits inside the scroller but under the footer.
  scroller.scrollTop +=
    target.getBoundingClientRect().bottom -
    (scroller.getBoundingClientRect().bottom - 4);
  await expect(target.getBoundingClientRect().bottom).toBeGreaterThan(
    footer.getBoundingClientRect().top,
  );
  // Focus once the frame carries the footer's measured height.
  const frame = table.parentElement;
  await waitFor(() =>
    expect(frame?.style.getPropertyValue("--data-table-footer-reserve")).toBe(
      `${footer.getBoundingClientRect().height}px`,
    ),
  );
  target.focus();
  await waitFor(() =>
    expect(target.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      footer.getBoundingClientRect().top,
    ),
  );
};

/**
 * A row control under the footer takes focus: it scrolls clear of the
 * footer instead of staying covered.
 */
export const FocusClearsTheFooter: Story = {
  tags: ["!dev", "!autodocs"],
  args: { selectable: true },
  decorators: [withScrollingFrame("16rem")],
  render: (args) => <MachinesWithFooter {...args} query="page=1&size=25" />,
  play: playFocusClearsTheFooter,
};

/**
 * The same in a narrow frame, where the bar wraps onto more lines than the
 * stylesheet's own reserve: the measured height is what focus clears.
 */
export const FocusClearsAWrappedFooter: Story = {
  tags: ["!dev", "!autodocs"],
  args: { selectable: true },
  decorators: [withScrollingFrame("16rem"), withFrame("16rem")],
  render: (args) => <MachinesWithFooter {...args} query="page=1&size=25" />,
  play: async (context) => {
    const table = await context.canvas.findByRole("table", {
      name: "Machines",
    });
    const footer = table.nextElementSibling;
    if (footer === null) {
      throw new Error("expected the footer");
    }
    // Wrapped: taller than the 3rem reserved before scripts measure it.
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );
    await expect(footer.getBoundingClientRect().height).toBeGreaterThan(
      3 * rem,
    );
    await playFocusClearsTheFooter(context);
  },
};

/**
 * A row control at a bounded table's bottom edge takes focus: the table
 * scrolls it up, keeping the footer's reserve below it. The reserve
 * is kept in a bounded table too, since its frame can run past the
 * viewport, under the stuck footer.
 */
export const FocusInABoundedTable: Story = {
  tags: ["!dev", "!autodocs"],
  args: { selectable: true },
  render: (args) => (
    <MachinesWithFooter
      {...args}
      options={tenThousand}
      virtualization={virtualization}
    />
  ),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    const frame = table.parentElement;
    const footer = table.nextElementSibling;
    if (frame === null || footer === null) {
      throw new Error("expected the frame and its footer");
    }
    // Once the footer is measured, the whole frame fits the viewport.
    await waitFor(() =>
      expect(frame.getBoundingClientRect().height).toBeLessThanOrEqual(
        window.innerHeight + 0.5,
      ),
    );
    frame.scrollIntoView({ block: "start" });
    const visibleBottom = (): number =>
      table.getBoundingClientRect().top + table.clientHeight;
    // The first row control the table's bottom edge cuts or hides, scrolled
    // into the table's view, just above that edge.
    const target = within(table)
      .getAllByRole("checkbox")
      .find((box) => box.getBoundingClientRect().bottom > visibleBottom());
    if (target === undefined) {
      throw new Error("expected a row at the table's bottom edge");
    }
    table.scrollTop +=
      target.getBoundingClientRect().bottom - (visibleBottom() - 4);
    target.focus();
    const reserve = footer.getBoundingClientRect().height;
    await waitFor(() =>
      expect(
        Math.abs(
          visibleBottom() - target.getBoundingClientRect().bottom - reserve,
        ),
      ).toBeLessThanOrEqual(1.5),
    );
  },
};

/** The root's border colour reaches every rule the table draws. */
export const BorderColourFromTheRoot: Story = {
  tags: ["!dev", "!autodocs"],
  args: {
    style: { "--data-table-border-color": "rgb(255, 0, 0)" } as CSSProperties,
  },
  render: (args) => <MachinesWithFooter {...args} />,
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    const header = table.querySelector(":scope > .header");
    if (header === null) {
      throw new Error("expected the header row group");
    }
    await expect(getComputedStyle(header).borderBlockEndColor).toBe(
      "rgb(255, 0, 0)",
    );
  },
};

/** A bounded table whose caller asks for more than the screen: it gets it. */
export const CallerMaximumWins: Story = {
  tags: ["!dev", "!autodocs"],
  args: { tableProps: { style: { maxBlockSize: "150svh" } } },
  render: (args) => (
    <MachinesWithFooter
      {...args}
      options={tenThousand}
      virtualization={virtualization}
    />
  ),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    await expect(
      Math.abs(table.getBoundingClientRect().height - 1.5 * window.innerHeight),
    ).toBeLessThanOrEqual(2);
  },
};

/**
 * A row control under the stuck footer, in a bounded table taller than the
 * screen, takes focus: the page scrolls it clear of the footer.
 */
export const FocusClearsAFooterUnderATallTable: Story = {
  tags: ["!dev", "!autodocs"],
  args: {
    selectable: true,
    tableProps: { style: { maxBlockSize: "150svh" } },
  },
  render: (args) => (
    <MachinesWithFooter
      {...args}
      options={tenThousand}
      virtualization={virtualization}
    />
  ),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    const frame = table.parentElement;
    const footer = table.nextElementSibling;
    if (frame === null || footer === null) {
      throw new Error("expected the frame and its footer");
    }
    await waitFor(() =>
      expect(frame.style.getPropertyValue("--data-table-footer-reserve")).toBe(
        `${footer.getBoundingClientRect().height}px`,
      ),
    );
    window.scrollTo(0, 0);
    // The first row control the stuck footer covers or hides below it.
    const footerTop = footer.getBoundingClientRect().top;
    const target = within(table)
      .getAllByRole("checkbox")
      .find((box) => box.getBoundingClientRect().bottom > footerTop);
    if (target === undefined) {
      throw new Error("expected a row beneath the footer");
    }
    // Scroll the page so it sits in the viewport, under the footer.
    window.scrollBy(
      0,
      target.getBoundingClientRect().bottom - (window.innerHeight - 4),
    );
    await expect(target.getBoundingClientRect().bottom).toBeGreaterThan(
      footer.getBoundingClientRect().top,
    );
    target.focus();
    await waitFor(() =>
      expect(target.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        footer.getBoundingClientRect().top,
      ),
    );
  },
};

/**
 * Sortable: a column marked `sortable` makes its heading a control that
 * sorts by it. Nothing is sorted yet, so no heading claims a sort.
 * Activating a heading sorts by that column alone and cycles ascending,
 * then descending, then back to the source's own order — enabling a sort
 * never lands on descending by accident. Shift with a click, Enter or Space
 * adds the column as a further term instead.
 *
 * Without scripting each sortable heading is a link to that next ordering,
 * from the first page. Region and Owner are not sortable, so they offer
 * nothing to activate.
 */
export const Sortable: Story = {
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: sortableColumnsCode,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns),
  play: async ({ canvas }) => {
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
 * Before the column menus' code loads, each header holds its menu
 * button's place, so the labels keep their width as the buttons arrive.
 */
export const MenuBeforeItsCodeLoads: Story = {
  name: "Column menu, before its code loads",
  decorators: [withHeldParts],
  tags: ["!autodocs"],
  render: renderMachines(sortableColumns),
  loaders: [() => ({ hold: holdDeferredParts() })],
  play: async ({ canvas, loaded }) => {
    const host = await canvas.findByRole("columnheader", { name: "Host" });
    const label = host.querySelector(".label") as HTMLElement;
    await expect(host.querySelector(":scope > .menu-slot")).not.toBe(null);
    await expect(
      canvas.queryByRole("button", { name: "Column options for Host" }),
    ).toBe(null);
    const before = label.getBoundingClientRect().width;
    await loaded["hold"].release();
    await expect(
      await canvas.findByRole("button", { name: "Column options for Host" }),
    ).toBeVisible();
    await expect(host.querySelector(":scope > .menu-slot")).toBe(null);
    await expect(label.getBoundingClientRect().width).toBe(before);
  },
};

/**
 * Sorted ascending: the Status heading reads `ascending`, and the rows fall
 * into running, failed and pending order — the order the collection declares
 * the status options in, its lifecycle rather than the alphabet — while
 * machines of one status keep the source's order among themselves.
 */
export const SortedAscending: Story = {
  name: "Sorted ascending",
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: sortableColumnsCode,
    prepare: `provider.store.query.setSort([{ field: "status", direction: "asc" }]);`,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns, { prepare: sortByStatus }),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("columnheader", { name: "Status" }),
      ).toHaveAttribute("aria-sort", "ascending"),
    );
    // The chevron repeats the order for the eye; an unsorted heading's sort
    // control shows none (its column menu keeps its own icon).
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: sortableColumnsCode,
    prepare: `provider.store.query.setSort([{ field: "cores", direction: "desc" }]);`,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns, { prepare: sortByCoresDescending }),
  play: async ({ canvas }) => {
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: oneTermColumnsCode,
    render: tableCode,
  }),
  render: renderMachines(markResizable(sortableColumns, ["status"]), {
    source: createOneTermSource,
  }),
  play: async ({ canvas }) => {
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
 * Sort the story's provider by status, then cores, before it renders.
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
 * a numeral and states it — Cores reads "descending, 2nd of 2" — while only
 * Status, the first term, reports the sort through `aria-sort`, so exactly
 * one heading ever claims it.
 */
export const SortedByTwoTerms: Story = {
  name: "Sorted by two terms",
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: sortableColumnsCode,
    prepare: `provider.store.query.setSort([
  { field: "status", direction: "asc" },
  { field: "cores", direction: "desc" },
]);`,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns, { prepare: sortByStatusThenCores }),
  play: async ({ canvas }) => {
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
 * Default ordering: this source documents that its pages come by host
 * when a query states no term, so the Host heading shows that order
 * and reports it — rows a source orders are never shown as unsorted. The
 * first activation of Host is still ascending, as a term of the reader's
 * own; clearing it returns to this.
 */
export const DefaultOrdering: Story = {
  name: "Default ordering",
  parameters: showConsumerCode({
    parts: tableParts,
    core: ["createArraySource"],
    source: "source",
    declarations: `const source = createArraySource({
  rows: machines,
  collection: machineCollection,
  defaultSort: [{ field: "name", direction: "asc" }],
});

${sortableColumnsCode}`,
    render: tableCode,
  }),
  render: renderMachines(sortableColumns, {
    source: () =>
      createMachineSource({
        defaultSort: [{ field: "name", direction: "asc" }],
      }),
  }),
  play: async ({ canvas }) => {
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
  parameters: showConsumerCode({
    parts: tableParts,
    imports: typedMachineImports,
    declarations: `${plainColumnsCode}

${nameMachineCode}`,
    render: selectableTableCode,
  }),
  args: { selectable: true },
  render: renderMachines(plainColumns),
  play: async ({ canvas }) => {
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
 * collection. The window shows five machines; two are selected — birch,
 * which is on this page, and ironwood, which is not. The header checkbox is
 * therefore mixed: one of the five rows it governs is selected.
 *
 * Checking it selects the five displayed machines and leaves ironwood
 * selected; unchecking it then removes those five and still leaves ironwood
 * alone. It never reaches a row the reader cannot see.
 */
export const SelectAllActsOnDisplayedRows: Story = {
  name: "Select all acts on displayed rows",
  parameters: showConsumerCode({
    parts: tableParts,
    imports: typedMachineImports,
    declarations: `${plainColumnsCode}

${nameMachineCode}`,
    query: "page=1&size=5",
    prepare: `provider.store.visit.selection.add(["m-02", "m-09"]);`,
    render: selectableTableCode,
  }),
  args: { selectable: true },
  render: renderMachines(plainColumns, {
    query: "page=1&size=5",
    prepare: selectOnAndOffThePage,
  }),
  play: async ({ canvas }) => {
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

const headedColumnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", rowHeader: true },
    { field: "status" },
    { field: "cores" },
  ],
});`;

/** The table with a row header and no getRowLabel: the header names each row. */
function HeadedMachinesTable(args: StoryTableProps): ReactElement {
  const provider = useMachineProvider({ query: "page=1&size=5" });
  return <Component {...args} provider={provider} columns={headedColumns} />;
}

/**
 * A row header: the host's cell is a `th scope="row"` that names its row,
 * and the row's checkbox is named by it.
 */
export const RowHeader: Story = {
  name: "Row header",
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: headedColumnsCode,
    query: "page=1&size=5",
    render: `<DataTable provider={provider} columns={columns} label="Machines" selectable />`,
  }),
  args: { selectable: true },
  render: (args) => <HeadedMachinesTable {...args} />,
  play: async ({ canvas }) => {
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
 * columns take their minimums — 160, 96 and 96. That is 544 of the 766
 * pixels inside the frame. Then the 222 left over are shared by weight, two
 * to one to one: Host would gain 111, Region and Owner 55.5 each. Region
 * reaches its 144 maximum first and hands its extra 7.5 back, split the same
 * two to one — so Host ends at 276, Region at 144 and Owner at 154. No
 * column is ever squeezed below its minimum to make room.
 */
export const FixedAndFlexibleColumns: Story = {
  name: "Fixed and flexible columns",
  parameters: showConsumerCode({
    parts: tableParts,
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: sizedColumnsCode,
    render: spellFramedTableCode("24rem"),
  }),
  decorators: [withFrame("24rem")],
  render: renderMachines(sizedColumns),
};

/** The sized columns, with Host, Region and Owner marked resizable. */
const resizableColumns = markResizable(plainSizedColumns, [
  "name",
  "region",
  "owner",
]);

/** The code a resizable table's stories show. */
const resizableCode = showConsumerCode({
  parts: tableParts,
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
 * Resizing never needs a pointer. Tab to the control — it is a focusable
 * separator named after its column, reporting its width and bounds — and
 * the left and right arrow keys step the edge. Escape abandons a drag in
 * progress and restores the width it started from. A width the reader sets
 * is kept: it is never quietly shrunk to suit the viewport afterwards.
 *
 * Owner is marked resizable too, but it is the last column: its trailing
 * edge is the table's own edge, with nothing beyond it to resize against,
 * so it has no control and takes whatever width the others leave.
 */
export const Resizable: Story = {
  parameters: resizableCode,
  decorators: [withFrame("48rem")],
  render: renderMachines(resizableColumns),
  play: async ({ canvas }) => {
    const controls = await canvas.findAllByRole("separator");
    await expect(controls).toHaveLength(2);
    await expect(canvas.queryByRole("separator", { name: /^Owner/ })).toBe(
      null,
    );
  },
};

/**
 * Before the handles' code loads, each resizable header keeps its handle's
 * place, so nothing moves as the handles arrive.
 */
export const ResizeBeforeItsCodeLoads: Story = {
  name: "Resize, before its code loads",
  decorators: [withFrame("48rem"), withHeldParts],
  tags: ["!autodocs"],
  render: renderMachines(resizableColumns),
  loaders: [() => ({ hold: holdDeferredParts() })],
  play: async ({ canvas, loaded }) => {
    const host = await canvas.findByRole("columnheader", { name: "Host" });
    const label = host.querySelector(".label") as HTMLElement;
    await expect(host.querySelector(":scope > .handle-slot")).not.toBe(null);
    await expect(canvas.queryByRole("separator")).toBe(null);
    const before = label.getBoundingClientRect().width;
    await loaded["hold"].release();
    await expect(await canvas.findAllByRole("separator")).toHaveLength(2);
    await expect(host.querySelector(":scope > .handle-slot")).toBe(null);
    await expect(label.getBoundingClientRect().width).toBe(before);
  },
};

/**
 * Mixed resizable columns: Host and Region are marked `resizable` and offer
 * a control; Status, Cores and Owner are not, so their edges carry none. A
 * control appears exactly where a column may be resized, and nowhere else.
 */
export const MixedResizableColumns: Story = {
  name: "Mixed resizable columns",
  parameters: showConsumerCode({
    parts: tableParts,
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
  render: renderMachines(markResizable(plainColumns, ["name", "region"])),
  play: async ({ canvas }) => {
    await canvas.findByRole("separator", { name: "Host" });
    await expect(
      canvas.getByRole("separator", { name: "Region" }),
    ).toBeInTheDocument();
    for (const name of ["Status", "Cores", "Owner"]) {
      await expect(canvas.queryByRole("separator", { name })).toBeNull();
    }
  },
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
  play: async ({ canvas }) => {
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    const before = Number(host.getAttribute("aria-valuenow"));
    const edge = host.getBoundingClientRect();
    const centre = edge.top + edge.height / 2;
    await userEvent.pointer({
      keys: "[MouseLeft]",
      target: host,
      coords: { clientX: edge.left + edge.width / 2, clientY: centre },
    });
    await expect(host.parentElement).toHaveAttribute("data-mode", "placing");
    await expect(host).toHaveAccessibleDescription(
      "Click or tap in the header row where the Host column should end. Press the edge again or Escape to cancel.",
    );
    const status = canvas.getByRole("columnheader", { name: "Status" });
    await userEvent.pointer({
      keys: "[MouseLeft]",
      target: status,
      coords: { clientX: edge.right + 40, clientY: centre },
    });
    await expect(host.parentElement).not.toHaveAttribute("data-mode");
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
  play: async ({ canvas }) => {
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    const edge = host.getBoundingClientRect();
    await userEvent.pointer({
      keys: "[MouseLeft]",
      target: host,
      coords: {
        clientX: edge.left + edge.width / 2,
        clientY: edge.top + edge.height / 2,
      },
    });
    await expect(host.parentElement).toHaveAttribute("data-mode", "placing");
    await expect(host).toHaveAccessibleDescription(
      "Click or tap in the header row where the Host column should end. Press the edge again or Escape to cancel.",
    );
    // The hint the handle is described by is drawn, not only read.
    const hint = host.ownerDocument.getElementById(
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", resizable: true, sizing: { kind: "flex", weight: 1, minPx: 120, maxPx: 320 } },
    { field: "region", header: "Region", resizable: true, sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 160 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 } },
  ],
});`,
    render: tableCode,
  }),
  decorators: [withFrame("48rem")],
  render: renderMachines(boundedColumns),
  play: async ({ canvas }) => {
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    const region = canvas.getByRole("separator", { name: /^Region/ });
    await expect(Number(host.getAttribute("aria-valuenow"))).toBeLessThan(320);
    await press(host, "ArrowRight", 20);
    await expect(host).toHaveAttribute("aria-valuenow", "320");
    await expect(host).toHaveAttribute("aria-valuemax", "320");
    await press(region, "ArrowLeft", 10);
    await expect(region).toHaveAttribute("aria-valuenow", "96");
    await expect(region).toHaveAttribute("aria-valuemin", "96");
  },
};

/**
 * Resize past the container: at first every column fits, with a little to
 * spare. Host has then been stepped right twenty-five times, far past the
 * room the frame has. Nothing is squeezed below its minimum — the flexible
 * columns fall back to theirs — and the table scrolls sideways instead,
 * keeping Host's edge in view so the control being moved never slips under
 * the table's own edge. The last column keeps its minimum once the table
 * scrolls.
 */
export const ResizePastTheContainer: Story = {
  name: "Resize past the container",
  parameters: showConsumerCode({
    parts: tableParts,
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
  render: renderMachines(markResizable(sizedColumns, ["name", "region"])),
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table");
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    await expect(table.scrollWidth).toBeLessThanOrEqual(table.clientWidth);
    await press(host, "ArrowRight", 25);
    await expect(table.scrollWidth).toBeGreaterThan(table.clientWidth);
    await expect(table.scrollLeft).toBeGreaterThan(0);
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", resizable: true, sizing: { kind: "fixed", px: 200 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "owner", header: "Owner", sizing: { kind: "fixed", px: 120 } },
  ],
});`,
    render: spellFramedTableCode("48rem"),
  }),
  decorators: [withFrame("48rem")],
  render: renderMachines(fixedColumns),
  play: async ({ canvas }) => {
    await expect(
      Math.round(
        measureWidth(
          await canvas.findByRole("columnheader", { name: /^Owner/ }),
        ),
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
function StatusCell({
  value,
}: DisplayFieldCellProps<Machine["status"]>): ReactElement {
  const { label, icon, tone } = statusDisplay[value];
  return (
    <span>
      <span style={{ color: tone }}>
        <Icon icon={icon} />{" "}
      </span>
      {label}
    </span>
  );
}

/** The plain columns, the Status column drawn by its own cell. */
const statusColumns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status", cell: StatusCell },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});

/**
 * Custom cell renderer: the Status column supplies its own `cell`, which
 * receives its typed value and record, and renders a marker in the status
 * icon colours beside the label. Every other column
 * keeps the default text. One column gets exceptional content without the
 * caller authoring any other header, row or cell.
 */
export const CustomCellRenderer: Story = {
  name: "Custom cell renderer",
  parameters: showConsumerCode({
    parts: ["DataTable", "type DisplayFieldCellProps", "createColumns"],
    imports: `import type { IconName } from "@canonical/ds-assets";
import { Icon } from "@canonical/react-ds-global";
import { type Machine, machineCollection, machines } from "./machines.js";`,
    declarations: `const statusDisplay: Record<Machine["status"], { label: string; icon: IconName; tone: string }> = {
  running: { label: "Running", icon: "success", tone: "var(--color-icon-success)" },
  failed: { label: "Failed", icon: "error", tone: "var(--color-icon-destructive)" },
  pending: { label: "Pending", icon: "queued", tone: "var(--color-icon-muted)" },
};

const StatusCell = ({ value }: DisplayFieldCellProps<Machine["status"]>) => {
  const shown = statusDisplay[value];
  return (
    <span>
      <span style={{ color: shown.tone }}>
        <Icon icon={shown.icon} />{" "}
      </span>
      {shown.label}
    </span>
  );
};

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status", cell: StatusCell },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`,
    render: tableCode,
  }),
  render: renderMachines(statusColumns),
};

/**
 * A Host cell handed its typed record, reading the row's selection from its
 * cell scope. The collection is the witness, so the cell is declared once,
 * at module scope, for every table over the collection.
 */
function HostCell({
  value,
  record,
}: DisplayFieldCellProps<string, Machine>): ReactElement {
  const cell = useDataViewsCell(machineCollection);
  const selected = useDataViewsValue(cell.selected);
  return (
    <span
      style={{
        fontWeight: selected
          ? "var(--typography-text-primary-bold-font-weight)"
          : undefined,
      }}
    >
      {value}
      <span style={{ color: "var(--color-text-muted)" }}>
        {" "}
        ({record.owner})
      </span>
    </span>
  );
}

const scopedColumns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", cell: HostCell },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
  ],
});

/**
 * Cell handed its record: the Host cell is handed its typed record, and
 * shows the owner, a field no column displays. It calls `useDataViewsCell`
 * for the row's selection, to set the host in bold once the row is
 * selected. Selecting a row re-renders its checkbox and its Host cell; the
 * row's other cells, and every other row, stay as they are.
 */
export const CellHandedItsRecord: Story = {
  name: "Cell handed its record",
  parameters: showConsumerCode({
    parts: [
      "DataTable",
      "type DisplayFieldCellProps",
      "createColumns",
      "useDataViewsCell",
      "useDataViewsValue",
    ],
    imports: typedMachineImports,
    declarations: `function HostCell({
  value,
  record,
}: DisplayFieldCellProps<string, Machine>) {
  // The collection is the witness for the row's selection.
  const { selected } = useDataViewsCell(machineCollection);
  const isSelected = useDataViewsValue(selected);
  return (
    <span
      style={{
        fontWeight: isSelected
          ? "var(--typography-text-primary-bold-font-weight)"
          : undefined,
      }}
    >
      {value}
      <span style={{ color: "var(--color-text-muted)" }}> ({record.owner})</span>
    </span>
  );
}

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", cell: HostCell },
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
 * `aria-busy`, and it does not claim the collection is empty — it does not
 * know yet.
 */
export const Loading: Story = {
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: `${plainColumnsCode}

// Shown while the source has not answered its first request.`,
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { source: createPendingSource }),
  play: async ({ canvas }) => {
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: `${plainColumnsCode}

// Shown once the source has failed its first request.`,
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { source: createFailingSource }),
  play: async ({ canvas }) => {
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: `${plainColumnsCode}

// Shown once the source answers that the request is forbidden.`,
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { source: createForbiddingSource }),
  play: async ({ canvas }) => {
    const status = await canvas.findByText(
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
 * matched nothing — there is nothing here to find.
 */
export const EmptyCollection: Story = {
  name: "Empty collection",
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: `${plainColumnsCode}

// Shown once the source has answered with no records.`,
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { source: createEmptySource }),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("There is nothing here yet."),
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
  parameters: showConsumerCode({
    parts: tableParts,
    declarations: plainColumnsCode,
    prepare: `provider.store.query.setSearch("quartz");`,
    render: tableCode,
  }),
  render: renderMachines(plainColumns, { prepare: searchForNothing }),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("No machines match this query."),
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
  parameters: showConsumerCode({
    parts: tableParts,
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

/** 24px: a dense row, the border beneath it included. */
const virtualization = virtualizeRows({ estimatedRowHeight: 24 });

/** Ten thousand machines, all in one window. */
const tenThousand = {
  source: () => createMachineSource({ rows: buildMachines(10_000) }),
  query: "page=1&size=10000",
} as const;

/** A virtualized story's render: its args, virtualized, over ten thousand machines. */
const renderVirtualized =
  (
    columns: readonly DataTableColumn<Machine>[],
  ): NonNullable<Story["render"]> =>
  (args) => (
    <MachinesTable
      {...args}
      columns={columns}
      virtualization={virtualization}
      options={tenThousand}
    />
  );

/**
 * A virtualized story's consumer code: the table, virtualized, in a capped
 * frame, over a provider whose window holds every one of ten thousand machines.
 */
const showVirtualizedCode = (
  columns: string,
  parts: readonly string[] = tableParts,
): NonNullable<Story["parameters"]> =>
  showConsumerCode({
    parts,
    imports: `import { virtualizeRows } from "@canonical/dataviews-react/virtualization";
${typedMachineImports}`,
    declarations: `// One descriptor serves any number of tables: each keeps its own
// viewport, measurements and focus.
const virtualization = virtualizeRows({ estimatedRowHeight: 24 });

${nameMachineCode}

${columns}`,
    query: "page=1&size=10000",
    render: `<DataTable
  provider={provider}
  columns={columns}
  label="Machines"
  selectable
  getRowLabel={nameMachine}
  virtualization={virtualization}
  tableProps={{ style: { maxBlockSize: "24rem" } }}
/>`,
  });

/** The logical positions of the rows mounted right now. */
const listMountedPositions = (table: HTMLElement): number[] =>
  [...table.querySelectorAll("tr")].map((row) =>
    Number(row.getAttribute("aria-rowindex")),
  );

/**
 * Virtualized: ten thousand machines in one window, and only the rows near the
 * viewport are mounted — a few dozen at a time, however far the table is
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
  parameters: showVirtualizedCode(`const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`),
  args: {
    selectable: true,
    tableProps: { style: { maxBlockSize: "24rem" } },
  },
  render: renderVirtualized(sortableColumns),
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table");
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    await expect(listMountedPositions(table).length).toBeLessThan(40);
    table.scrollTop = table.scrollHeight;
    const last = await canvas.findByText("node-09999.example.com");
    await expect(last.closest("tr")).toHaveAttribute("aria-rowindex", "10001");
    await expect(listMountedPositions(table).length).toBeLessThan(40);
  },
};

/** A note that wraps onto as many lines as it needs. */
function WrappingNote({
  record,
}: DisplayFieldCellProps<unknown, Machine>): ReactElement {
  return <span style={{ whiteSpace: "normal" }}>{record.note}</span>;
}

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
    `function WrappingNote({ record }: DisplayFieldCellProps<unknown, Machine>) {
  return <span style={{ whiteSpace: "normal" }}>{record.note}</span>;
}

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "fixed", px: 224 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 96 } },
    {
      id: "note",
      header: "Note",
      cell: WrappingNote,
      sizing: { kind: "flex", weight: 1, minPx: 160 },
    },
  ],
});`,
    ["DataTable", "type DisplayFieldCellProps", "createColumns"],
  ),
  args: {
    selectable: true,
    tableProps: { style: { maxBlockSize: "24rem" } },
  },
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
          cell: WrappingNote,
          sizing: { kind: "flex", weight: 1, minPx: 160 },
        },
      ],
    }),
  ),
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table");
    await canvas.findByText("node-00000.example.com");
    table.scrollTop = table.scrollHeight / 2;
    await waitFor(() =>
      expect(Math.min(...listMountedPositions(table).slice(1))).toBeGreaterThan(
        1000,
      ),
    );
    const header = table.querySelector(".ds.data-table > .table > .header");
    const body = table.querySelector(".ds.data-table-body");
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
  parameters: showVirtualizedCode(`const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`),
  args: {
    selectable: true,
    tableProps: { style: { maxBlockSize: "24rem" } },
  },
  render: renderVirtualized(plainColumns),
  play: async ({ canvas }) => {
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
    await expect(checkbox).toHaveFocus();
    await expect(checkbox.closest("tr")).toHaveAttribute("aria-rowindex", "2");
  },
};
