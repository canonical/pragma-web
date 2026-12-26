/*
 * Past the size a file usually keeps: the stories of the query bar are the
 * twins of those React keeps in one file under the same title, in the same
 * order, so the two are read side by side, and they share this file's fixtures.
 */
import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing } from "lit";
import { useMemo } from "storybook/preview-api";
import { expect, userEvent, waitFor } from "storybook/test";
import { createColumns, type DisplayFieldCellProps } from "../../../index.js";
import {
  type BarStoryArgs,
  PANEL_SIZE,
  renderBarMachines,
  showBarCode,
} from "../../../storybook/bar/index.js";
import { withAppScope } from "../../../storybook/decorators/index.js";
import {
  findFramedPage,
  loadServerPage,
  queryDeep,
  readFocus,
  renderWithoutScripts,
  replaceText,
} from "../../../storybook/index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import serverPages from "./DataViewsQueryBar.server.ts?server";
import "./index.js";

const meta = {
  title: "patterns/DataViews/Controls/QueryBar",
  tags: ["experimental"],
  component: "ds-data-views-query-bar",
  decorators: [withAppScope],
  argTypes: {
    label: { control: "text" },
    quickFilters: { control: "object" },
  },
  // The suggestions are a popover in the top layer, which escapes every
  // container, so each docs preview gets its own frame.
  parameters: {
    docs: { story: { inline: false, iframeHeight: "560px" } },
  },
} satisfies Meta<BarStoryArgs>;

export default meta;
type Story = StoryObj<BarStoryArgs>;

type Canvas = ReturnType<typeof queryDeep>;

/** The bar's own entry. */
const findEntry = (canvas: Canvas): HTMLInputElement =>
  canvas.getByRole("combobox", { name: "Filter machines" });

/** The table's record rows: every row but the header's. */
const countRows = (canvas: Canvas): number =>
  canvas.getAllByRole("row").length - 1;

/**
 * Default: the bar at rest over sixty machines. Focus the field to see the
 * fields; type to narrow them, and Enter or a click to start a clause.
 */
export const Default: Story = {
  parameters: showBarCode(),
  render: (args) => renderBarMachines(args),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() => expect(countRows(canvas)).toBe(50));
    await expect(findEntry(canvas)).toHaveValue("");
  },
};

/**
 * The suggestions open: focusing the field lists the fields any operator is
 * offered on.
 */
export const SuggestionsOpen: Story = {
  name: "Suggestions open",
  parameters: showBarCode({ query: "status=deployed" }),
  render: (args) => renderBarMachines(args, { query: "status=deployed" }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(findEntry(canvas));
    await waitFor(() =>
      expect(findEntry(canvas)).toHaveAttribute("aria-expanded", "true"),
    );
  },
};

/**
 * Building a chip by keys: a field typed and chosen, its operator, then a
 * value and Enter again. The rows narrow, and focus is back in the entry.
 */
export const BuildAChip: Story = {
  name: "Build a chip",
  parameters: showBarCode(),
  render: (args) => renderBarMachines(args),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() => expect(countRows(canvas)).toBe(50));
    await userEvent.click(findEntry(canvas));
    await userEvent.keyboard("sta{ArrowDown}{Enter}");
    await waitFor(() =>
      expect(readFocus()).toBe(
        canvas.getByRole("combobox", { name: "Operator for status" }),
      ),
    );
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(readFocus()).toBe(
        canvas.getByRole("combobox", { name: "Value for status" }),
      ),
    );
    await userEvent.keyboard("dep{Enter}{Enter}");
    await waitFor(() => expect(readFocus()).toBe(findEntry(canvas)));
    await expect(
      canvas.getByRole("group", { name: "status is deployed" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(countRows(canvas)).toBe(12));
  },
};

/**
 * Each field kind: a chip on a choice, a list of tags, a number in its
 * display unit, presence, text and a date.
 */
export const EachFieldKind: Story = {
  name: "Each field kind",
  parameters: showBarCode({
    query:
      "status=deployed&tags=ex-gpu&memory__gte=65536&owner__isSet=true&hostname__contains=node-1&deployed__lte=2026-06-30",
  }),
  render: (args) =>
    renderBarMachines(args, {
      query:
        "status=deployed&tags=ex-gpu&memory__gte=65536&owner__isSet=true&hostname__contains=node-1&deployed__lte=2026-06-30",
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("group", { name: /^memory at least 64.GiB$/ }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("group", { name: "owner has a value" }),
    ).toBeInTheDocument();
  },
};

/** Several values: one chip holding any of three statuses, in canonical order. */
export const SeveralValues: Story = {
  name: "Several values",
  parameters: showBarCode({
    query: "status=deployed&status=ready&status=allocated",
  }),
  render: (args) =>
    renderBarMachines(args, {
      query: "status=deployed&status=ready&status=allocated",
    }),
  play: async ({ canvasElement }) => {
    await expect(
      queryDeep(canvasElement).getByRole("group", {
        name: "status is any of allocated, deployed, ready",
      }),
    ).toBeInTheDocument();
  },
};

/**
 * Same field, AND: two chips on tags, so a machine holds both, beside one
 * chip holding either.
 */
export const SameFieldAnd: Story = {
  name: "Two clauses on one field",
  parameters: showBarCode({
    query: "tags=ex-gpu&tags__isAny__1=ex-nvme&status=deployed&status=ready",
  }),
  render: (args) =>
    renderBarMachines(args, {
      query: "tags=ex-gpu&tags__isAny__1=ex-nvme&status=deployed&status=ready",
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("group", { name: "tags is ex-gpu" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("group", { name: "tags is ex-nvme" }),
    ).toBeInTheDocument();
  },
};

/**
 * A change from outside the bar, such as another control, while a chip is
 * being edited: the edit keeps its entry, its text and focus.
 */
export const OutsideChange: Story = {
  name: "Outside change",
  parameters: showBarCode({
    query: "status=deployed",
    declarations: `// A press that takes no focus, so an edit in the bar keeps it.
const keepFocus = (event: Event) => event.preventDefault();`,
    above: `<button
  type="button"
  @pointerdown=\${keepFocus}
  @mousedown=\${keepFocus}
  @click=\${() =>
    provider.store.query.setPredicate({
      field: "tags",
      operator: "isAny",
      operands: ["ex-ssd"],
    })}
>
  Show only machines tagged ex-ssd
</button>`,
  }),
  render: (args) =>
    renderBarMachines(args, {
      query: "status=deployed",
      withOutsideChange: true,
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: "deployed" }),
    );
    const value = await canvas.findByRole("combobox", {
      name: "Value for status",
    });
    await waitFor(() => expect(readFocus()).toBe(value));
    await userEvent.keyboard("rea");
    await userEvent.click(
      canvas.getByRole("button", { name: "Show only machines tagged ex-ssd" }),
    );
    await waitFor(() =>
      expect(
        canvas.getByRole("group", { name: "tags is ex-ssd" }),
      ).toBeInTheDocument(),
    );
    await expect(readFocus()).toBe(value);
    await expect(value).toHaveValue("rea");
  },
};

/**
 * Overflow: seven chips in a field just wider than the narrow form hold
 * one line while it is not focused, with the count of those hidden;
 * focusing it wraps them.
 */
export const Overflow: Story = {
  parameters: showBarCode({
    inlineSize: "38rem",
    query:
      "status=deployed&tags=ex-gpu&tags__isAny__1=ex-nvme&memory__gte=8192&memory__lte=65536&owner__isSet=true&hostname__contains=node&deployed__gte=2026-01-01",
  }),
  render: (args) =>
    renderBarMachines(args, {
      inlineSize: "38rem",
      query:
        "status=deployed&tags=ex-gpu&tags__isAny__1=ex-nvme&memory__gte=8192&memory__lte=65536&owner__isSet=true&hostname__contains=node&deployed__gte=2026-01-01",
    }),
};

/** An instance, shaped after LXD: its status, and the phase it is in. */
type Instance = {
  readonly id: string;
  readonly name: string;
  readonly status: "Running" | "Stopped";
  readonly phase: string;
};

/**
 * The instances' collection: the source reads a starting instance as
 * Running, as LXD's status does, while its phase says Starting.
 */
const instanceCollection = createCollection({
  identify: (instance: Instance) => instance.id,
  fields: [
    { field: "status", kind: "choices", options: ["Running", "Stopped"] },
    { field: "name", kind: "text", label: "Instance" },
  ],
});

const instances: readonly Instance[] = [
  { id: "i1", name: "ex-web-1", status: "Running", phase: "Running" },
  { id: "i2", name: "ex-web-2", status: "Running", phase: "Starting" },
  { id: "i3", name: "ex-db-1", status: "Stopped", phase: "Stopped" },
  { id: "i4", name: "ex-db-2", status: "Running", phase: "Starting" },
];

const instanceColumns = createColumns({
  collection: instanceCollection,
  columns: [
    { field: "name" },
    {
      id: "phase",
      header: "Phase",
      // An instance's phase, which no field of the collection carries.
      cell: ({ record }: DisplayFieldCellProps<unknown, Instance>) =>
        record.phase,
    },
  ],
});

/** The bar over the instances, as an application writes it. */
const INSTANCES_CODE = `import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { createColumns } from "@canonical/dataviews-lit";
import "@canonical/dataviews-lit/DataViews";
import "@canonical/dataviews-lit/DataViewsQueryBar";
import "@canonical/dataviews-lit/DataViewsTable";
import { html } from "lit";
import { type Instance, instances } from "./instances.js";

// The source reads a starting instance as Running, while its phase says
// Starting.
const instanceCollection = createCollection({
  identify: (instance: Instance) => instance.id,
  fields: [
    { field: "status", kind: "choices", options: ["Running", "Stopped"] },
    { field: "name", kind: "text", label: "Instance" },
  ],
});

const columns = createColumns({
  collection: instanceCollection,
  columns: [
    { field: "name" },
    // An instance's phase, which no field of the collection carries.
    { id: "phase", header: "Phase", cell: ({ record }) => record.phase },
  ],
});

// Built once: the elements observe it, which starts its source.
const provider = createDataViewsProvider({
  collection: instanceCollection,
  source: createArraySource({
    rows: instances,
    collection: instanceCollection,
  }),
  initialState: { query: "status=Running" },
});

export const page = html\`<ds-data-views .provider=\${provider}>
  <ds-data-views-query-bar></ds-data-views-query-bar>
  <ds-data-views-table
    label="Instances"
    .columns=\${columns}
  ></ds-data-views-table>
</ds-data-views>\`;`;

/**
 * Status alias: the chip says what was asked, "status is Running", and the
 * rows say what they are: a starting instance counts as running, so it
 * stays in the result with its own phase beside it.
 */
export const StatusAlias: Story = {
  name: "Status alias",
  parameters: { docs: { source: { code: INSTANCES_CODE } } },
  render: (args) => {
    const provider = useMemo(
      () =>
        createDataViewsProvider({
          collection: instanceCollection,
          source: createArraySource({
            rows: instances,
            collection: instanceCollection,
          }),
          initialState: { query: "status=Running" },
        }),
      [],
    );
    return html`<ds-data-views .provider=${provider} .messages=${args.messages}
      ><ds-data-views-query-bar
        label=${args.label ?? nothing}
      ></ds-data-views-query-bar
      ><ds-data-views-table
        label="Instances"
        .columns=${instanceColumns}
      ></ds-data-views-table
    ></ds-data-views>`;
  },
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("group", { name: "status is Running" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(countRows(canvas)).toBe(3));
    await expect(canvas.getAllByText("Starting")).toHaveLength(2);
  },
};

/**
 * With the query in the address: each clause added or cleared is a step of
 * history, so Back after the clear control brings the clauses back.
 */
export const WithHistory: Story = {
  name: "With history",
  parameters: showBarCode({
    query: "status=deployed&status=ready",
    core: ["createWindowNavigation"],
    navigation: "createWindowNavigation()",
  }),
  render: (args) =>
    renderBarMachines(args, {
      query: "status=deployed&status=ready",
      withHistory: true,
    }),
};

/**
 * A range: a field's lower and upper bound as one chip. Each bound edits
 * its own value; removing the chip removes both in one step, which one
 * Back brings back, the query being kept in the frame's address.
 */
export const Range: Story = {
  parameters: showBarCode({
    query: "memory__gte=8192&memory__lte=65536",
    core: ["createWindowNavigation"],
    navigation: "createWindowNavigation()",
  }),
  render: (args) =>
    renderBarMachines(args, {
      query: "memory__gte=8192&memory__lte=65536",
      withHistory: true,
    }),
  play: async ({ canvasElement }) => {
    await expect(
      queryDeep(canvasElement).getByRole("group", {
        name: "memory at least 8\u00a0GiB and at most 64\u00a0GiB",
      }),
    ).toBeInTheDocument();
  },
};

/**
 * A contradiction: a lower bound above the upper. The line below the field
 * warns that nothing matches, and Merge swaps the bounds into one range.
 */
export const Contradiction: Story = {
  parameters: showBarCode({ query: "memory__gte=131072&memory__lte=65536" }),
  render: (args) =>
    renderBarMachines(args, { query: "memory__gte=131072&memory__lte=65536" }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByText(
        "The memory filters cannot all hold, so nothing matches.",
      ),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Merge the memory filters" }),
    ).toBeVisible();
  },
};

/**
 * Invalid input: a number typed in a unit the field lacks. The entry is
 * marked, and the line below the field says why, and that what applied
 * still does.
 */
export const InvalidInput: Story = {
  name: "Invalid input",
  parameters: showBarCode({ query: "memory__gte=65536" }),
  render: (args) => renderBarMachines(args, { query: "memory__gte=65536" }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^64.GiB$/ }));
    const value = canvas.getByRole<HTMLInputElement>("combobox", {
      name: "Value for memory",
    });
    await replaceText(value, "16 GX{Enter}");
    await expect(value).toHaveAttribute("aria-invalid", "true");
    await expect(
      canvas.getByText(/The previous restriction still applies\./),
    ).toBeVisible();
  },
};

/**
 * A refused link: the address asks for a status the machines lack. The
 * clause shows as a refused chip, its reason described; Clear removes it.
 */
export const RefusedLink: Story = {
  name: "Refused link",
  parameters: showBarCode({
    declarations: `// The page was opened at ?status=melted&tags=ex-gpu, a link asking for a
// status the machines lack.`,
    core: ["createWindowNavigation"],
    navigation: "createWindowNavigation()",
  }),
  render: (args) =>
    renderBarMachines(args, { params: "status=melted&tags=ex-gpu" }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Clear status" }),
    ).toHaveAccessibleDescription(/^status: /);
    // The reason shows below the field too.
    const line = canvas.getByText(/^status: .*melted/, {
      selector: ".ds.data-views-query-bar-message-line .text",
    });
    await expect(line).toBeVisible();
  },
};

/**
 * Presets: named values offered first among a field's values. "Deployed
 * this year" resolves to the year's first day when it is chosen.
 */
export const Presets: Story = {
  args: {
    presets: {
      deployed: [
        {
          label: "Deployed this year",
          resolve: () => ({
            operator: "gte",
            operands: [`${new Date().getFullYear()}-01-01`],
          }),
        },
      ],
      status: [
        {
          label: "Not deployed",
          resolve: () => ({ operator: "isNone", operands: ["deployed"] }),
        },
      ],
    },
  },
  parameters: showBarCode({
    names: ["type DataViewsQueryBarProps"],
    declarations: `// Named values, by field; each resolves when it is chosen.
const presets: DataViewsQueryBarProps["presets"] = {
  deployed: [
    {
      label: "Deployed this year",
      resolve: () => ({
        operator: "gte",
        operands: [\`\${new Date().getFullYear()}-01-01\`],
      }),
    },
  ],
  status: [
    {
      label: "Not deployed",
      resolve: () => ({ operator: "isNone", operands: ["deployed"] }),
    },
  ],
};`,
    bar: `<ds-data-views-query-bar .presets=\${presets}></ds-data-views-query-bar>`,
  }),
  render: (args) => renderBarMachines(args),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(findEntry(canvas));
    await userEvent.type(findEntry(canvas), "deployed{Enter}");
    const operator = canvas.getByRole("combobox", {
      name: "Operator for deployed",
    });
    await userEvent.type(operator, ">=");
    const value = canvas.getByRole("combobox", { name: "Value for deployed" });
    await waitFor(() => expect(readFocus()).toBe(value));
    // The field's preset comes first among its values.
    await waitFor(() =>
      expect(canvas.getAllByRole("option").at(0)).toHaveTextContent(
        "Deployed this year",
      ),
    );
  },
};

/** The bar's shadow root in a story's frame, once its page stands whole. */
const findFramedBar = async (canvasElement: HTMLElement) => {
  const canvas = await findFramedPage(canvasElement);
  const bar = canvasElement
    .querySelector("iframe")
    ?.contentDocument?.querySelector("ds-data-views-query-bar")?.shadowRoot;
  if (bar == null) throw new Error("the frame holds no query bar");
  return { canvas, bar };
};

/**
 * No JavaScript, with an address: the server's markup, in a frame that runs
 * no script. The search is a GET form around a plain input that keeps the
 * filters in hidden fields; each chip's remove control and the clear control
 * are links; the filters form sits in a disclosure, "Filters (n)". A link
 * followed or a form sent shows, in the frame, the page it leads to; the
 * preview's `query` parameter sets the address the story opens on.
 */
export const NoJavaScriptHref: Story = {
  name: "No JavaScript, with an address",
  parameters: showBarCode({
    request:
      "/machines?status=deployed&memory__gte=8192&memory__lte=65536&q=web",
    withTable: false,
  }),
  loaders: [
    loadServerPage(
      serverPages,
      "href",
      () => import("./DataViewsQueryBar.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The bar, with an address", {
      follow: page.follow,
      minBlockSize: PANEL_SIZE,
    }),
  play: async ({ canvasElement }) => {
    const { canvas, bar } = await findFramedBar(canvasElement);
    await expect(bar.querySelector("search > form")).toHaveAttribute(
      "method",
      "get",
    );
    await expect(
      canvas.getByRole("link", { name: "Remove status is deployed" }),
    ).toBeVisible();
  },
};

/**
 * No JavaScript, in memory: the same markup with nothing to lead to. No
 * form, no address and no name: the controls show the query, inert, and
 * work once scripts run.
 */
export const NoJavaScriptMemory: Story = {
  name: "No JavaScript, memory",
  parameters: showBarCode({ query: "status=deployed&q=web", withTable: false }),
  loaders: [
    loadServerPage(
      serverPages,
      "memory",
      () => import("./DataViewsQueryBar.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The bar, in memory", {
      follow: page.follow,
      minBlockSize: PANEL_SIZE,
    }),
  play: async ({ canvasElement }) => {
    const { canvas, bar } = await findFramedBar(canvasElement);
    await expect(bar.querySelector("search")).toBeNull();
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
  },
};
