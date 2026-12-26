<script lang="ts" module>
  // Longer than a sitting, and one file: Storybook makes one page of the
  // stories of one file, in their order there, and a story moved to another
  // leaves the table's page. Its columns, its code and its play are its own.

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
    type SortableField,
  } from "@canonical/dataviews-core/testing";
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, waitFor, within } from "storybook/test";
  import type { Component, ComponentProps } from "svelte";
  import {
    withAppScope,
    withFlexColumn,
    withFrame,
    withGridTrack,
  } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import MachinesTable from "../../../storybook/MachinesTable.svelte";
  import RuledHeader from "../../../storybook/RuledHeader.svelte";
  import showConsumerCode from "../../../storybook/showConsumerCode.js";
  import type {
    MachineProvider,
    StoryWords,
  } from "../../../storybook/types.js";
  import { createColumns } from "../../columns/index.js";
  import { Icon } from "../../common/Icon/index.js";
  import { virtualizeRows } from "../../virtualization/index.js";
  import DataViewsTable from "./DataViewsTable.svelte";

  /** The table's own props, less the ones a story's collection supplies. */
  type StoryArgs = StoryWords & {
    label: string;
    selectable?: boolean;
    style?: string;
    tableProps?: { style?: string };
  };

  const { Story } = defineMeta({
    title: "patterns/DataViews/Renderers/DataTable",
    tags: ["experimental"],
    // Each story supplies its own provider and columns, so the args are the
    // props a control can edit.
    component: DataViewsTable as unknown as Component<StoryArgs>,
    decorators: [withAppScope],
    argTypes: dropControls(
      "provider",
      "columns",
      "getRowLabel",
      "status",
      "virtualization",
    ),
    args: { label: "Machines" },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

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

  // Every sortable column below is on a field the example source orders by:
  // a `sortable` column on any other field would draw a plain heading.
  const sortable = (field: SortableField, header: string) =>
    ({ field, header, sortable: true }) as const;

  const sortableColumns = createColumns({
    collection: machineCollection,
    columns: [
      sortable("name", "Host"),
      sortable("status", "Status"),
      { field: "region", header: "Region" },
      sortable("cores", "Cores"),
      { field: "owner", header: "Owner" },
    ],
  });

  const oneTermColumns = createColumns({
    collection: machineCollection,
    columns: [
      sortable("name", "Host"),
      { ...sortable("status", "Status"), resizable: true },
      { field: "region", header: "Region" },
      sortable("cores", "Cores"),
      { field: "owner", header: "Owner" },
    ],
  });

  /** The sized columns, and whether the two that take an edge are resizable. */
  const declareSized = (resizable: boolean) =>
    createColumns({
      collection: machineCollection,
      columns: [
        {
          field: "name",
          header: "Host",
          sizing: { kind: "flex", weight: 2, minPx: 160 },
          resizable,
        },
        {
          field: "status",
          header: "Status",
          sizing: { kind: "fixed", px: 112 },
        },
        {
          field: "region",
          header: "Region",
          sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 },
          resizable,
        },
        { field: "cores", header: "Cores", sizing: { kind: "fixed", px: 80 } },
        {
          field: "owner",
          header: "Owner",
          sizing: { kind: "flex", weight: 1, minPx: 96 },
        },
      ],
    });
  const sizedColumns = declareSized(false);
  const sizedResizableColumns = declareSized(true);
  /** The sizing rule each sized column states under its name. */
  const SIZED_RULES = [
    ["name", "flex ×2 · min 160"],
    ["status", "fixed 112"],
    ["region", "flex ×1 · 96–144"],
    ["cores", "fixed 80"],
    ["owner", "flex ×1 · min 96"],
  ] as const;

  /** The sized columns under their plain headings, three of them resizable. */
  const resizableColumns = createColumns({
    collection: machineCollection,
    columns: [
      {
        field: "name",
        header: "Host",
        sizing: { kind: "flex", weight: 2, minPx: 160 },
        resizable: true,
      },
      { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
      {
        field: "region",
        header: "Region",
        sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 },
        resizable: true,
      },
      { field: "cores", header: "Cores", sizing: { kind: "fixed", px: 80 } },
      {
        field: "owner",
        header: "Owner",
        sizing: { kind: "flex", weight: 1, minPx: 96 },
        resizable: true,
      },
    ],
  });

  const mixedResizableColumns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host", resizable: true },
      { field: "status", header: "Status" },
      { field: "region", header: "Region", resizable: true },
      { field: "cores", header: "Cores" },
      { field: "owner", header: "Owner" },
    ],
  });

  const boundedColumns = createColumns({
    collection: machineCollection,
    columns: [
      {
        field: "name",
        header: "Host",
        sizing: { kind: "flex", weight: 1, minPx: 120, maxPx: 320 },
        resizable: true,
      },
      {
        field: "region",
        header: "Region",
        sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 160 },
        resizable: true,
      },
      { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
      {
        field: "owner",
        header: "Owner",
        sizing: { kind: "flex", weight: 1, minPx: 96 },
      },
    ],
  });
  const BOUNDED_RULES = [
    ["name", "resizable · 120–320"],
    ["region", "resizable · 96–160"],
    ["status", "fixed 112"],
    ["owner", "takes the rest"],
  ] as const;

  const fixedColumns = createColumns({
    collection: machineCollection,
    columns: [
      {
        field: "name",
        header: "Host",
        sizing: { kind: "fixed", px: 200 },
        resizable: true,
      },
      { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
      { field: "owner", header: "Owner", sizing: { kind: "fixed", px: 120 } },
    ],
  });
  const FIXED_RULES = [
    ["name", "resizable · fixed 200"],
    ["status", "fixed 112"],
    ["owner", "fixed 120"],
  ] as const;

  const headedColumns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", rowHeader: true },
      { field: "status" },
      { field: "cores" },
    ],
  });

  const scopedColumns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "region", header: "Region" },
      { field: "cores", header: "Cores" },
    ],
  });

  const longColumns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host", sizing: { kind: "fixed", px: 176 } },
      { field: "status", header: "Status", sizing: { kind: "fixed", px: 96 } },
      {
        id: "note",
        header: "Note",
        sizing: { kind: "flex", weight: 1, minPx: 160 },
      },
    ],
  });

  /** How a status is drawn: its words, its icon and the icon's colour. */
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
  } as const satisfies Record<Machine["status"], object>;

  const sortBy =
    (field: SortableField, direction: "asc" | "desc") =>
    (provider: MachineProvider): void => {
      provider.store.query.setSort([{ field, direction }]);
    };
  const sortByStatusThenCores = (provider: MachineProvider): void => {
    provider.store.query.setSort([
      { field: "status", direction: "asc" },
      { field: "cores", direction: "desc" },
    ]);
  };
  const selectOnAndOffThePage = (provider: MachineProvider): void => {
    provider.store.selection.add(["m-02", "m-09"]);
  };
  const searchForNothing = (provider: MachineProvider): void => {
    provider.store.query.setSearch("quartz");
  };

  /** What every table story imports from the package. */
  const tableParts = ["DataViewsTable", "createColumns"];
  /** The table, as a story's consumer code places it. */
  const tableCode = `<DataViewsTable {provider} {columns} label="Machines" />`;
  const plainColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;
  const sortableColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`;
  const oneTermColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status", header: "Status", sortable: true, resizable: true },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});`;
  const sizedColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "flex", weight: 2, minPx: 160 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "region", header: "Region", sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 } },
    { field: "cores", header: "Cores", sizing: { kind: "fixed", px: 80 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 } },
  ],
});`;
  const sizedResizableColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "flex", weight: 2, minPx: 160 }, resizable: true },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "region", header: "Region", sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 }, resizable: true },
    { field: "cores", header: "Cores", sizing: { kind: "fixed", px: 80 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 } },
  ],
});`;
  const mixedResizableColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", resizable: true },
    { field: "status", header: "Status" },
    { field: "region", header: "Region", resizable: true },
    { field: "cores", header: "Cores" },
    { field: "owner", header: "Owner" },
  ],
});`;
  const boundedColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "flex", weight: 1, minPx: 120, maxPx: 320 }, resizable: true },
    { field: "region", header: "Region", sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 160 }, resizable: true },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 } },
  ],
});`;
  const fixedColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "fixed", px: 200 }, resizable: true },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "owner", header: "Owner", sizing: { kind: "fixed", px: 120 } },
  ],
});`;
  const headedColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", rowHeader: true },
    { field: "status" },
    { field: "cores" },
  ],
});`;
  const scopedColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host" },
    { field: "status", header: "Status" },
    { field: "region", header: "Region" },
    { field: "cores", header: "Cores" },
  ],
});`;
  const longColumnsCode = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "fixed", px: 176 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 96 } },
    { id: "note", header: "Note", sizing: { kind: "flex", weight: 1, minPx: 160 } },
  ],
});`;
  /** The table with its selection column, each row named by its host. */
  const selectableTableCode = `<DataViewsTable
  {provider}
  {columns}
  label="Machines"
  selectable
  getRowLabel={(machine) => machine.name}
/>`;
  /** The table inside a frame of the given width. */
  const spellFramedTableCode = (width: string, table = tableCode): string =>
    `<div style="max-width: ${width}">
  ${table.replaceAll("\n", "\n  ")}
</div>`;
  /** The table over the application's own source, with what a note says of it. */
  const showSourceCode = (note: string, columns = plainColumnsCode) =>
    showConsumerCode({
      parts: tableParts,
      columns,
      source: "machinesApi",
      declarations: `\n${note}`,
      markup: tableCode,
    });
  const statusCellCode = `<DataViewsTable {provider} {columns} label="Machines">
  <columns.Content column="status">
    {#snippet cell({ value })}
      {@const { label, icon, tone } = statusDisplay[value]}
      <span>
        <span style="color: {tone}">
          <svg class="ds icon" viewBox="0 0 16 16" aria-hidden="true">
            <use href="/icons/{icon}.svg#{icon}"></use>
          </svg>
        </span>
        {label}
      </span>
    {/snippet}
  </columns.Content>
</DataViewsTable>`;
  const statusDisplayCode = `
const statusDisplay = {
  running: { label: "Running", icon: "success", tone: "var(--color-icon-success)" },
  failed: { label: "Failed", icon: "error", tone: "var(--color-icon-destructive)" },
  pending: { label: "Pending", icon: "queued", tone: "var(--color-icon-muted)" },
};`;
  const hostCellCode = `<DataViews {provider}>
  <DataViewsTable
    {columns}
    label="Machines"
    selectable
    getRowLabel={(machine) => machine.name}
  >
    <columns.Content column="name">
      {#snippet cell({ value, record, selected })}
        <span style:font-weight={selected ? "var(--typography-text-primary-bold-font-weight)" : undefined}>
          {value}
          <span style="color: var(--color-text-muted)">({record.owner})</span>
        </span>
      {/snippet}
    </columns.Content>
  </DataViewsTable>
</DataViews>`;
  const noteCellCode = `<DataViewsTable {provider} {columns} label="Machines">
  <columns.Content column="note">
    {#snippet cell({ record })}{record.note}{/snippet}
  </columns.Content>
</DataViewsTable>`;
  const resizableCode = showConsumerCode({
    parts: tableParts,
    columns: `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "flex", weight: 2, minPx: 160 }, resizable: true },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 112 } },
    { field: "region", header: "Region", sizing: { kind: "flex", weight: 1, minPx: 96, maxPx: 144 }, resizable: true },
    { field: "cores", header: "Cores", sizing: { kind: "fixed", px: 80 } },
    { field: "owner", header: "Owner", sizing: { kind: "flex", weight: 1, minPx: 96 }, resizable: true },
  ],
});`,
    markup: tableCode,
  });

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

  /** What placing a column's edge says of the handle. */
  const PLACEMENT_HINT =
    "Click or tap in the header row where the Host column should end. Press the edge again or Escape to cancel.";

  const playWithPagination: Play = async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    const bar = canvas.getByRole("navigation", { name: "Pagination" });
    await expect(within(table).queryByRole("navigation")).toBeNull();
    // Outside the table's frame, and right after it.
    await expect(table.parentElement?.nextElementSibling).toBe(bar);
  };

  const playInANarrowGrid: Play = async ({ canvas }) => {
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
  };

  const playInAShortFlexColumn: Play = async ({ canvas }) => {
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
  };

  const playBorderColour: Play = async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    const header = table.querySelector(":scope > .header");
    if (header === null) throw new Error("expected the header row group");
    await expect(getComputedStyle(header).borderBlockEndColor).toBe(
      "rgb(255, 0, 0)",
    );
  };

  const playSortable: Play = async ({ canvas }) => {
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
  };

  const playSortedAscending: Play = async ({ canvas }) => {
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
  };

  const playSortedDescending: Play = async ({ canvas }) => {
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
  };

  const playSortLimitedToOneTerm: Play = async ({ canvas }) => {
    const hostSort = await canvas.findByRole("button", { name: "Host" });
    const host = canvas.getByRole("columnheader", { name: "Host" });
    await userEvent.click(hostSort);
    const status = canvas.getByRole("columnheader", { name: "Status" });
    within(status).getByRole("button", { name: "Status" }).focus();
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    const refusal = "Sort unchanged: this source orders by at most 1 term.";
    await expect(await within(status).findByText(refusal)).toBeInTheDocument();
    await expect(host).toHaveAttribute("aria-sort", "ascending");
    // Back to the source's own order, which leaves the story at rest.
    await userEvent.click(hostSort);
    await userEvent.click(hostSort);
    await waitFor(() => expect(host).not.toHaveAttribute("aria-sort"));
    await waitFor(() =>
      expect(within(status).queryByText(refusal)).not.toBeInTheDocument(),
    );
  };

  const playSortedByTwoTerms: Play = async ({ canvas }) => {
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
  };

  const playDefaultOrdering: Play = async ({ canvas }) => {
    await waitFor(() =>
      expect(
        canvas.getByRole("columnheader", { name: "Host" }),
      ).toHaveAttribute("aria-sort", "ascending"),
    );
    await expect(
      canvas.getByRole("button", { name: "Host" }),
    ).toHaveAccessibleDescription("ascending");
  };

  const playSelectable: Play = async ({ canvas }) => {
    await canvas.findByRole("checkbox", {
      name: "Select all displayed machines",
    });
    const [selection, ...columns] = canvas.getAllByRole("columnheader");
    await expect(selection === undefined ? null : measureWidth(selection)).toBe(
      32,
    );
    const shared = columns.reduce(
      (total, column) => total + column.getBoundingClientRect().width,
      0,
    );
    await expect(
      Math.abs(32 + shared - canvas.getByRole("table").clientWidth),
    ).toBeLessThanOrEqual(1);
  };

  const playSelectAll: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByRole("checkbox", { name: "Select birch.example.com" }),
    ).toBeChecked();
    await expect(
      canvas.getByRole("checkbox", { name: "Select all displayed machines" }),
    ).toBePartiallyChecked();
  };

  const playRowHeader: Play = async ({ canvas }) => {
    const [header] = await canvas.findAllByRole("rowheader");
    await expect(header).toHaveAttribute("scope", "row");
    const name = header?.textContent ?? "";
    await expect(canvas.getByRole("row", { name })).toBeInTheDocument();
    await expect(
      canvas.getByRole("checkbox", { name: `Select ${name}` }),
    ).toBeInTheDocument();
  };

  const playResizable: Play = async ({ canvas }) => {
    const controls = await canvas.findAllByRole("separator");
    await expect(controls).toHaveLength(2);
    await expect(canvas.queryByRole("separator", { name: /^Owner/ })).toBe(
      null,
    );
  };

  const playMixedResizable: Play = async ({ canvas }) => {
    await canvas.findByRole("separator", { name: "Host" });
    await expect(
      canvas.getByRole("separator", { name: "Region" }),
    ).toBeInTheDocument();
    for (const name of ["Status", "Cores", "Owner"]) {
      await expect(canvas.queryByRole("separator", { name })).toBeNull();
    }
  };

  const playResizeWithoutDragging: Play = async ({ canvas }) => {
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
    await expect(host).toHaveAccessibleDescription(PLACEMENT_HINT);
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
  };

  const playPlacingAColumnsEdge: Play = async ({ canvas }) => {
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
    await expect(host).toHaveAccessibleDescription(PLACEMENT_HINT);
    const hint = host.ownerDocument.getElementById(
      host.getAttribute("aria-describedby") ?? "",
    );
    await expect(hint).toBeVisible();
  };

  const playResizeWithinBounds: Play = async ({ canvas }) => {
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    const region = canvas.getByRole("separator", { name: /^Region/ });
    await expect(Number(host.getAttribute("aria-valuenow"))).toBeLessThan(320);
    await press(host, "ArrowRight", 20);
    await expect(host).toHaveAttribute("aria-valuenow", "320");
    await expect(host).toHaveAttribute("aria-valuemax", "320");
    await press(region, "ArrowLeft", 10);
    await expect(region).toHaveAttribute("aria-valuenow", "96");
    await expect(region).toHaveAttribute("aria-valuemin", "96");
  };

  const playResizePastTheContainer: Play = async ({ canvas }) => {
    const table = await canvas.findByRole("table");
    const host = await canvas.findByRole("separator", { name: /^Host/ });
    await expect(table.scrollWidth).toBeLessThanOrEqual(table.clientWidth);
    await press(host, "ArrowRight", 25);
    await expect(table.scrollWidth).toBeGreaterThan(table.clientWidth);
    // The edge being moved stays inside the table's visible width.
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
  };

  const playSpaceAfterFixedColumns: Play = async ({ canvas }) => {
    await expect(
      Math.round(
        measureWidth(
          await canvas.findByRole("columnheader", { name: /^Owner/ }),
        ),
      ),
    ).toBe(120);
  };

  const playLoading: Play = async ({ canvas }) => {
    await expect(await canvas.findByText("Loading…")).toBeInTheDocument();
    await expect(canvas.getByRole("table")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  };

  const playFailed: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        "These machines could not be loaded: the machine inventory could not be reached.",
      ),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("table")).toHaveAttribute(
      "aria-busy",
      "false",
    );
  };

  const playNoAccess: Play = async ({ canvas }) => {
    const status = await canvas.findByText(
      "You do not have permission to see these machines.",
    );
    await expect(status.closest("[data-status]")).toHaveAttribute(
      "data-status",
      "no-access",
    );
  };

  const playEmptyCollection: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByText("There is nothing here yet."),
    ).toBeInTheDocument();
  };

  const playNoMatch: Play = async ({ canvas }) => {
    await expect(
      await canvas.findByText("No machines match this query."),
    ).toBeInTheDocument();
  };

  /** 24px: a dense row, the border beneath it included. */
  const virtualization = virtualizeRows({ estimatedRowHeight: 24 });

  /** Ten thousand machines, all in one window. */
  const tenThousand = {
    source: () => createMachineSource({ rows: buildMachines(10_000) }),
    query: "page=1&size=10000",
  } as const;

  /** A note that wraps onto as many lines as it needs, beside two fixed columns. */
  const notedColumns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host", sizing: { kind: "fixed", px: 224 } },
      { field: "status", header: "Status", sizing: { kind: "fixed", px: 96 } },
      {
        id: "note",
        header: "Note",
        sizing: { kind: "flex", weight: 1, minPx: 160 },
      },
    ],
  });

  /**
   * A virtualized story's consumer code: the table, virtualized, in a capped
   * frame, over a provider whose window holds every one of ten thousand
   * machines.
   */
  const showVirtualizedCode = (columns: string, content = "") =>
    showConsumerCode({
      parts: ["DataViewsTable"],
      imports:
        'import { virtualizeRows } from "@canonical/dataviews-svelte/virtualization";',
      columns,
      declarations: `// One descriptor serves any number of tables: each keeps its own
// viewport, measurements and focus.
const virtualization = virtualizeRows({ estimatedRowHeight: 24 });`,
      query: "page=1&size=10000",
      markup: `<DataViewsTable
  {provider}
  {columns}
  label="Machines"
  selectable
  getRowLabel={(machine) => machine.name}
  {virtualization}
  tableProps={{ style: "max-block-size: 24rem" }}
${content === "" ? "/>" : `>\n${content}\n</DataViewsTable>`}`,
    });

  /** The logical positions of the rows mounted right now. */
  const listMountedPositions = (table: HTMLElement): number[] =>
    [...table.querySelectorAll("tr")].map((row) =>
      Number(row.getAttribute("aria-rowindex")),
    );

  const playBoundedInTheViewport: Play = async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    await expect(
      table.parentElement?.getBoundingClientRect().height,
    ).toBeLessThanOrEqual(window.innerHeight + 0.5);
  };

  const playCallerMaximumWins: Play = async ({ canvas }) => {
    const table = await canvas.findByRole("table", { name: "Machines" });
    await waitFor(() =>
      expect(table).toHaveAttribute("aria-rowcount", "10001"),
    );
    await expect(
      Math.abs(table.getBoundingClientRect().height - 1.5 * window.innerHeight),
    ).toBeLessThanOrEqual(2);
  };

  const playVirtualized: Play = async ({ canvas }) => {
    const table = canvas.getByRole("table");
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
  };

  const playVirtualizedVariableHeights: Play = async ({ canvas }) => {
    const table = canvas.getByRole("table");
    await canvas.findByText("node-00000.example.com");
    // The first rows are measured before the scroll, so what they add to the
    // table's height stands above the rows scrolled to.
    await waitFor(() =>
      expect(table.querySelector(".ds.data-table-body")).toHaveAttribute(
        "aria-busy",
        "false",
      ),
    );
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
    // The row being read is one the browser has painted: rows are mounted
    // and measured within one frame, and read here after it.
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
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
  };

  const playVirtualizedKeepsFocus: Play = async ({ canvas }) => {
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
  };
</script>

<!-- Every column shows the field it names, as text. The rows share one track list, so every column lines up without a width on any cell. The header row sits on the second background layer, and a row takes the ghost fill under the pointer. -->
<Story name="Default" parameters={showConsumerCode({ parts: tableParts, columns: plainColumnsCode, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} />{/snippet}
</Story>

<!-- With pagination: the bar beside the table, over the same provider. -->
<Story name="With Pagination" exportName="WithPagination" play={playWithPagination} parameters={showConsumerCode({ parts: ["DataViewsTable", "DataViewsPagination", "createColumns"], columns: plainColumnsCode, query: "page=1&size=5", markup: `${tableCode}\n<DataViewsPagination {provider} sizes={[5, 10, 25]} />` })}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ query: "page=1&size=5" }} pagination />{/snippet}
</Story>

<!-- A grid track narrower than the columns: the table, not the page, scrolls. -->
<Story name="In A Narrow Grid" exportName="InANarrowGrid" tags={["!dev", "!autodocs"]} decorators={[withGridTrack("20rem")]} play={playInANarrowGrid}>
  {#snippet template(args)}<MachinesTable {...args} columns={sizedColumns}>{#each SIZED_RULES as [column, rule] (column)}<sizedColumns.Content {column}>{#snippet header({ text })}<RuledHeader {text} {rule} />{/snippet}</sizedColumns.Content>{/each}</MachinesTable>{/snippet}
</Story>

<!-- A column flex box shorter than the rows: the table, not the page, scrolls. -->
<Story name="In A Short Flex Column" exportName="InAShortFlexColumn" tags={["!dev", "!autodocs"]} decorators={[withFlexColumn("16rem")]} play={playInAShortFlexColumn}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ query: "page=1&size=25" }} />{/snippet}
</Story>

<!-- A bounded table, with its frame's borders, fits in the viewport. -->
<Story name="Bounded In The Viewport" exportName="BoundedInTheViewport" tags={["!dev", "!autodocs"]} play={playBoundedInTheViewport}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ ...tenThousand }} pagination {virtualization} />{/snippet}
</Story>

<!-- The root's border colour reaches every rule the table draws. -->
<Story name="Border Colour From The Root" exportName="BorderColourFromTheRoot" tags={["!dev", "!autodocs"]} args={{ style: "--data-table-border-color: rgb(255, 0, 0)" }} play={playBorderColour}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ query: "page=1&size=5" }} pagination />{/snippet}
</Story>

<!-- A bounded table whose caller asks for more than the screen: it gets it. -->
<Story name="Caller Maximum Wins" exportName="CallerMaximumWins" tags={["!dev", "!autodocs"]} args={{ tableProps: { style: "max-block-size: 150svh" } }} play={playCallerMaximumWins}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ ...tenThousand }} pagination {virtualization} />{/snippet}
</Story>

<!-- A column marked `sortable` makes its heading a control that sorts by it. Nothing is sorted yet, so no heading claims a sort. Activating a heading sorts by that column alone and cycles ascending, then descending, then back to the source's own order, so enabling a sort never lands on descending by accident. Shift with a click, Enter or Space adds the column as a further term instead. Without scripts each sortable heading is a link to that next ordering, from the first page. Region and Owner are not sortable, so they offer nothing to activate. -->
<Story name="Sortable" play={playSortable} parameters={showConsumerCode({ parts: tableParts, columns: sortableColumnsCode, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={sortableColumns} />{/snippet}
</Story>

<!-- The Status heading reads `ascending`, and the rows fall into running, failed and pending order. That is the order the collection declares the status options in, its lifecycle rather than the alphabet, while machines of one status keep the source's order among themselves. -->
<Story name="Sorted ascending" exportName="SortedAscending" play={playSortedAscending} parameters={showConsumerCode({ parts: tableParts, columns: sortableColumnsCode, prepare: `provider.store.query.setSort([{ field: "status", direction: "asc" }]);`, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={sortableColumns} options={{ prepare: sortBy("status", "asc") }} />{/snippet}
</Story>

<!-- The Cores heading reads `descending`, largest machine first. Activating it once more clears the order rather than starting over at ascending. -->
<Story name="Sorted descending" exportName="SortedDescending" play={playSortedDescending} parameters={showConsumerCode({ parts: tableParts, columns: sortableColumnsCode, prepare: `provider.store.query.setSort([{ field: "cores", direction: "desc" }]);`, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={sortableColumns} options={{ prepare: sortBy("cores", "desc") }} />{/snippet}
</Story>

<!-- This source orders by a single term. Sort by a heading, then Shift-activate another: the ordering stays as it was, and the second heading says why below it while focus is in that heading or its menu, and until the ordering changes. Activating a heading without Shift still sorts by that column alone. -->
<Story name="Sort limited to one term" exportName="SortLimitedToOneTerm" play={playSortLimitedToOneTerm} parameters={showSourceCode("// The source's capabilities declare `sort.terms: 1`.", oneTermColumnsCode)}>
  {#snippet template(args)}<MachinesTable {...args} columns={oneTermColumns} options={{ source: createOneTermSource }} />{/snippet}
</Story>

<!-- Running, failed and pending machines, and the largest first within each status. Each sorted heading shows its place as a numeral and states it: Cores reads "descending, 2nd of 2". Only Status, the first term, reports the sort through `aria-sort`, so exactly one heading ever claims it. -->
<Story name="Sorted by two terms" exportName="SortedByTwoTerms" play={playSortedByTwoTerms} parameters={showConsumerCode({ parts: tableParts, columns: sortableColumnsCode, prepare: `provider.store.query.setSort([
  { field: "status", direction: "asc" },
  { field: "cores", direction: "desc" },
]);`, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={sortableColumns} options={{ prepare: sortByStatusThenCores }} />{/snippet}
</Story>

<!-- This source documents that its pages come by host when a query states no term, so the Host heading shows that order and reports it: rows a source orders are never shown as unsorted. The first activation of Host is still ascending, as a term of the reader's own; clearing it returns to this. -->
<Story name="Default ordering" exportName="DefaultOrdering" play={playDefaultOrdering} parameters={showConsumerCode({ parts: tableParts, columns: sortableColumnsCode, source: `createArraySource({
    rows: machines,
    collection: machineCollection,
    defaultSort: [{ field: "name", direction: "asc" }],
  })`, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={sortableColumns} options={{ source: () => createMachineSource({ defaultSort: [{ field: "name", direction: "asc" }] }) }} />{/snippet}
</Story>

<!-- A leading 32px column of the design system's checkboxes, backed by the provider's selection. The column's width is the stylesheet's, and the data columns share what it leaves. Each checkbox is named after its record (`Select alder.example.com`) rather than its position, and each row reports `aria-selected` from the same selection its checkbox reads, so the two cannot disagree. A selected row takes the information tint. -->
<Story name="Selectable" args={{ selectable: true }} play={playSelectable} parameters={showConsumerCode({ parts: tableParts, columns: plainColumnsCode, markup: selectableTableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} />{/snippet}
</Story>

<!-- Select all governs the page, not the collection. The window shows five machines; two are selected: birch, which is on this page, and ironwood, which is not. The header checkbox is therefore mixed: one of the five rows it governs is selected. Checking it selects the five displayed machines and leaves ironwood selected; unchecking it then removes those five and still leaves ironwood alone. It never reaches a row the reader cannot see. -->
<Story name="Select all acts on displayed rows" exportName="SelectAllActsOnDisplayedRows" args={{ selectable: true }} play={playSelectAll} parameters={showConsumerCode({ parts: tableParts, columns: plainColumnsCode, query: "page=1&size=5", prepare: `provider.store.selection.add(["m-02", "m-09"]);`, markup: selectableTableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ query: "page=1&size=5", prepare: selectOnAndOffThePage }} />{/snippet}
</Story>

<!-- The host's column is marked `rowHeader`, so its cell is a `th scope="row"` that names its row, and the row's checkbox is named by it. -->
<Story name="Row header" exportName="RowHeader" args={{ selectable: true }} play={playRowHeader} parameters={showConsumerCode({ parts: tableParts, columns: headedColumnsCode, query: "page=1&size=5", markup: `<DataViewsTable {provider} {columns} label="Machines" selectable />` })}>
  {#snippet template(args)}<MachinesTable {...args} columns={headedColumns} options={{ query: "page=1&size=5" }} named={false} />{/snippet}
</Story>

<!-- Each heading states its rule under its name, and the widths follow from those rules in two steps. First the reserved widths: Status and Cores keep their fixed 112 and 80, and the flexible columns take their minimums, 160, 96 and 96. That is 544 of the 766 pixels inside the frame. Then the 222 left over are shared by weight, two to one to one: Host would gain 111, Region and Owner 55.5 each. Region reaches its 144 maximum first and hands its extra 7.5 back, split the same two to one, so Host ends at 276, Region at 144 and Owner at 154. No column is ever squeezed below its minimum to make room. -->
<Story name="Fixed and flexible columns" exportName="FixedAndFlexibleColumns" decorators={[withFrame("48rem")]} parameters={showConsumerCode({ parts: tableParts, columns: sizedColumnsCode, markup: spellFramedTableCode("48rem") })}>
  {#snippet template(args)}<MachinesTable {...args} columns={sizedColumns}>{#each SIZED_RULES as [column, rule] (column)}<sizedColumns.Content {column}>{#snippet header({ text })}<RuledHeader {text} {rule} />{/snippet}</sizedColumns.Content>{/each}</MachinesTable>{/snippet}
</Story>

<!-- In a frame narrower than the columns' minimum widths added together, the table scrolls sideways rather than compressing, hiding or wrapping a column. Every column sits at its minimum or fixed width, and the row fills and the header's background still span every column when scrolled. -->
<Story name="Horizontal scroll" exportName="HorizontalScroll" decorators={[withFrame("24rem")]} parameters={showConsumerCode({ parts: tableParts, columns: sizedColumnsCode, markup: spellFramedTableCode("24rem") })}>
  {#snippet template(args)}<MachinesTable {...args} columns={sizedColumns}>{#each SIZED_RULES as [column, rule] (column)}<sizedColumns.Content {column}>{#snippet header({ text })}<RuledHeader {text} {rule} />{/snippet}</sizedColumns.Content>{/each}</MachinesTable>{/snippet}
</Story>

<!-- Host and Region carry a resize control at their trailing edge. Drag it to set the column's width; the preview is live and nothing is committed until the pointer is released. Resizing never needs a pointer. Tab to the control, a focusable separator named after its column that reports its width and bounds, and the left and right arrow keys step the edge. Escape abandons a drag in progress and restores the width it started from. A width the reader sets is kept: it is never quietly shrunk to suit the viewport afterwards. Owner is marked resizable too, but it is the last column: its trailing edge is the table's own edge, with nothing beyond it to resize against, so it has no control and takes whatever width the others leave. -->
<Story name="Resizable" decorators={[withFrame("48rem")]} play={playResizable} parameters={resizableCode}>
  {#snippet template(args)}<MachinesTable {...args} columns={resizableColumns} />{/snippet}
</Story>

<!-- Host and Region are marked `resizable` and offer a control; Status, Cores and Owner are not, so their edges carry none. A control appears exactly where a column may be resized, and nowhere else. -->
<Story name="Mixed resizable columns" exportName="MixedResizableColumns" decorators={[withFrame("48rem")]} play={playMixedResizable} parameters={showConsumerCode({ parts: tableParts, columns: mixedResizableColumnsCode, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={mixedResizableColumns} />{/snippet}
</Story>

<!-- A press on a column's edge that does not travel starts placing it, and the next press in the header row says where the column should end. The edge takes the focus colour and a hint shows under the heading until then; a press on the edge again, a press outside the header row, Escape or leaving the column cancels with nothing changed. Host has been pressed once, then pressed again where it should end. -->
<Story name="Resize without dragging" exportName="ResizeWithoutDragging" decorators={[withFrame("48rem")]} play={playResizeWithoutDragging} parameters={resizableCode}>
  {#snippet template(args)}<MachinesTable {...args} columns={resizableColumns} />{/snippet}
</Story>

<!-- The state between the two presses: the Host column's edge is being placed, so its hairline is a focused one and the hint below the heading says where to press and how to cancel. The story ends there. -->
<Story name="Placing a column's edge" exportName="PlacingAColumnsEdge" decorators={[withFrame("48rem")]} play={playPlacingAColumnsEdge} parameters={resizableCode}>
  {#snippet template(args)}<MachinesTable {...args} columns={resizableColumns} />{/snippet}
</Story>

<!-- A resize stops at the column's declared minimum and maximum, by pointer or by keyboard, however many times the column has been resized before. Host starts between its bounds and has been stepped right twenty times, stopping at its 320 maximum; Region starts at its 160 maximum and has been stepped left ten times, stopping at its 96 minimum. Each control reports its bounds. Owner, the last column, takes whatever width is left. -->
<Story name="Resize within bounds" exportName="ResizeWithinBounds" decorators={[withFrame("48rem")]} play={playResizeWithinBounds} parameters={showConsumerCode({ parts: tableParts, columns: boundedColumnsCode, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={boundedColumns}>{#each BOUNDED_RULES as [column, rule] (column)}<boundedColumns.Content {column}>{#snippet header({ text })}<RuledHeader {text} {rule} />{/snippet}</boundedColumns.Content>{/each}</MachinesTable>{/snippet}
</Story>

<!-- At first every column fits, with a little to spare. Host has then been stepped right twenty-five times, far past the room the frame has. Nothing is squeezed below its minimum: the flexible columns fall back to theirs, and the table scrolls sideways instead, keeping Host's edge in view so the control being moved never slips under the table's own edge. The last column keeps its minimum once the table scrolls. -->
<Story name="Resize past the container" exportName="ResizePastTheContainer" decorators={[withFrame("36rem")]} play={playResizePastTheContainer} parameters={showConsumerCode({ parts: tableParts, columns: sizedResizableColumnsCode, markup: spellFramedTableCode("36rem") })}>
  {#snippet template(args)}<MachinesTable {...args} columns={sizedResizableColumns}>{#each SIZED_RULES as [column, rule] (column)}<sizedResizableColumns.Content {column}>{#snippet header({ text })}<RuledHeader {text} {rule} />{/snippet}</sizedResizableColumns.Content>{/each}</MachinesTable>{/snippet}
</Story>

<!-- Every column here is fixed, and together they are narrower than the frame. Each keeps its declared width, Owner its 120, and the space past the last is the table's, left empty rather than stretching a column past its declaration. A flexible last column would take it, up to its own maximum. -->
<Story name="Space after fixed columns" exportName="SpaceAfterFixedColumns" decorators={[withFrame("48rem")]} play={playSpaceAfterFixedColumns} parameters={showConsumerCode({ parts: tableParts, columns: fixedColumnsCode, markup: spellFramedTableCode("48rem") })}>
  {#snippet template(args)}<MachinesTable {...args} columns={fixedColumns}>{#each FIXED_RULES as [column, rule] (column)}<fixedColumns.Content {column}>{#snippet header({ text })}<RuledHeader {text} {rule} />{/snippet}</fixedColumns.Content>{/each}</MachinesTable>{/snippet}
</Story>

<!-- The Status column is given its own `cell` in the markup, by the list's own `<columns.Content>`. It is handed its typed value and record, and draws a marker in the status icon colours beside the label. Every other column keeps the default text. One column gets exceptional content without the caller writing any other header, row or cell. -->
<Story name="Custom cell renderer" exportName="CustomCellRenderer" parameters={showConsumerCode({ parts: tableParts, columns: plainColumnsCode, declarations: statusDisplayCode, markup: statusCellCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns}><plainColumns.Content column="status">{#snippet cell({ value })}<span><span style="color: {statusDisplay[value].tone}"><Icon icon={statusDisplay[value].icon} />{" "}</span>{statusDisplay[value].label}</span>{/snippet}</plainColumns.Content></MachinesTable>{/snippet}
</Story>

<!-- The Host cell is handed its typed record, and shows the owner, a field no column displays. It is handed too whether its row is `selected`, to set the host in bold once it is. Selecting a row draws its checkbox and its Host cell again; the row's other cells, and every other row, stay as they are. -->
<Story name="Cell handed its record" exportName="CellHandedItsRecord" args={{ selectable: true }} parameters={showConsumerCode({ parts: ["DataViews"], columns: scopedColumnsCode, markup: hostCellCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={scopedColumns} rooted><scopedColumns.Content column="name">{#snippet cell({ value, record, selected })}<span style:font-weight={selected ? "var(--typography-text-primary-bold-font-weight)" : undefined}>{value}<span style="color: var(--color-text-muted)">{" "}({record.owner})</span></span>{/snippet}</scopedColumns.Content></MachinesTable>{/snippet}
</Story>

<!-- The source has been asked and never answers, so the story stays in this state for good. The table says it is loading and reports `aria-busy`, and it does not claim the collection is empty: it does not know yet. -->
<Story name="Loading" play={playLoading} parameters={showSourceCode("// Shown while the source has not answered its first request.")}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ source: createPendingSource }} />{/snippet}
</Story>

<!-- The first request failed, so there are no rows to keep. The table shows the source's own reason in the error text colour. A read that fails is never reported as an empty collection or as a query that matched nothing. -->
<Story name="Failed" play={playFailed} parameters={showSourceCode("// Shown once the source has failed its first request, with its reason.")}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ source: createFailingSource }} />{/snippet}
</Story>

<!-- The source answered that the reader may not see these rows. Every row, count and facet is withdrawn, the status says so without the server's words, and nothing is in the error colour, since nothing malfunctioned. A change of filter or search asks again. -->
<Story name="No access" exportName="NoAccess" play={playNoAccess} parameters={showSourceCode("// Shown once the source answers that the request is forbidden.")}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ source: createForbiddingSource }} />{/snippet}
</Story>

<!-- The source answered, with no filter or search applied, and has nothing in it. This is a different message from a query that matched nothing: there is nothing here to find. -->
<Story name="Empty collection" exportName="EmptyCollection" play={playEmptyCollection} parameters={showSourceCode("// Shown once the source has answered with no records.")}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ source: createEmptySource }} />{/snippet}
</Story>

<!-- The collection has machines, but the search for `quartz` matches none of their hosts or owners. The table says the query matched nothing, which tells the reader to change the query rather than that the collection is empty. -->
<Story name="No match" exportName="NoMatch" play={playNoMatch} parameters={showConsumerCode({ parts: tableParts, columns: plainColumnsCode, prepare: `provider.store.query.setSearch("quartz");`, markup: tableCode })}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ prepare: searchForNothing }} />{/snippet}
</Story>

<!-- A note too long for its column is cut with an ellipsis on one line instead of wrapping the row taller or widening the track the solver sized. The full value is still the cell's text, so it is what assistive technology reads and what a copy selects. -->
<Story name="Long values" exportName="LongValues" decorators={[withFrame("40rem")]} parameters={showConsumerCode({ parts: tableParts, columns: longColumnsCode, markup: spellFramedTableCode("40rem", noteCellCode) })}>
  {#snippet template(args)}<MachinesTable {...args} columns={longColumns}><longColumns.Content column="note">{#snippet cell({ record })}{record.note}{/snippet}</longColumns.Content></MachinesTable>{/snippet}
</Story>

<!-- Ten thousand machines in one window, and only the rows near the viewport are mounted: a few dozen at a time, however far the table is scrolled. The table is its own scroll viewport, here capped at 24rem, with the header held above its rows. Every row still counts. The table reports ten thousand and one rows, the header's included, and each mounted row its position among them, so a screen reader never takes the last mounted row for the last row. Sorting, selection and the header's select-all reach every row of the result window, mounted or not. -->
<Story name="Virtualized" args={{ selectable: true, tableProps: { style: "max-block-size: 24rem" } }} play={playVirtualized} parameters={showVirtualizedCode(sortableColumnsCode)}>
  {#snippet template(args)}<MachinesTable {...args} columns={sortableColumns} options={{ ...tenThousand }} {virtualization} />{/snippet}
</Story>

<!-- Rows of different heights: each note wraps onto as many lines as it needs, so a row runs from one line to three. The estimate only places a row until it is mounted; then it is measured, and the space of the rows around it follows. When a row above the viewport turns out taller than its estimate, the view stays on the rows being read rather than jumping. -->
<Story name="Virtualized variable heights" exportName="VirtualizedVariableHeights" args={{ selectable: true, tableProps: { style: "max-block-size: 24rem" } }} decorators={[withFrame("40rem")]} play={playVirtualizedVariableHeights} parameters={showVirtualizedCode(`export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sizing: { kind: "fixed", px: 224 } },
    { field: "status", header: "Status", sizing: { kind: "fixed", px: 96 } },
    { id: "note", header: "Note", sizing: { kind: "flex", weight: 1, minPx: 160 } },
  ],
});`, `  <columns.Content column="note">
    {#snippet cell({ record })}<span style="white-space: normal">{record.note}</span>{/snippet}
  </columns.Content>`)}>
  {#snippet template(args)}<MachinesTable {...args} columns={notedColumns} options={{ ...tenThousand }} {virtualization}><notedColumns.Content column="note">{#snippet cell({ record })}<span style="white-space: normal">{record.note}</span>{/snippet}</notedColumns.Content></MachinesTable>{/snippet}
</Story>

<!-- The first machine's checkbox has focus, and the table is scrolled thousands of rows past it. Its row stays mounted, with a neighbour on each side, so focus is never dropped and Tab or Shift+Tab from it still reaches the rows beside it. Once focus leaves the table, the row is let go. -->
<Story name="Virtualized keeps focus" exportName="VirtualizedKeepsFocus" args={{ selectable: true, tableProps: { style: "max-block-size: 24rem" } }} play={playVirtualizedKeepsFocus} parameters={showVirtualizedCode(plainColumnsCode)}>
  {#snippet template(args)}<MachinesTable {...args} columns={plainColumns} options={{ ...tenThousand }} {virtualization} />{/snippet}
</Story>
