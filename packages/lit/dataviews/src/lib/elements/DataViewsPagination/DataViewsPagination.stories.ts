import { machineCollection } from "@canonical/dataviews-core/testing";
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html, nothing, type TemplateResult } from "lit";
import { expect, waitFor } from "storybook/test";
import { createColumns } from "../../../index.js";
import {
  withAppScope,
  withMachineRoot,
} from "../../../storybook/decorators/index.js";
import {
  findFramedPage,
  loadServerPage,
  queryDeep,
  renderWithoutScripts,
  type StoryWords,
  showCode,
  withoutControls,
} from "../../../storybook/index.js";
import "../DataViewsTable/index.js";
import serverPages from "./DataViewsPagination.server.ts?server";
import "./index.js";

/** The part's own properties, and the words its root speaks: its args. */
type StoryPaginationProps = StoryWords & {
  readonly label?: string;
  readonly sizes?: readonly number[];
};

const meta = {
  title: "patterns/DataViews/Controls/Pagination",
  tags: ["experimental"],
  component: "ds-data-views-pagination",
  decorators: [withAppScope],
  args: {
    sizes: [5, 10, 25],
  },
  argTypes: {
    label: { control: "text" },
    ...withoutControls("provider", "labels"),
  },
} satisfies Meta<StoryPaginationProps>;

export default meta;
type Story = StoryObj<StoryPaginationProps>;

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

const composition = `<ds-data-views .provider=\${provider}>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
  <ds-data-views-pagination .sizes=\${[5, 10, 25]}></ds-data-views-pagination>
</ds-data-views>`;

const ELEMENTS = ["DataViews", "DataViewsPagination", "DataViewsTable"];

/** A composed collection inside the story's root: its table and its pagination. */
const renderComposed = (args: StoryPaginationProps): TemplateResult =>
  html`<ds-data-views-table
      label="Machines"
      .columns=${columns}
    ></ds-data-views-table
    ><ds-data-views-pagination
      label=${args.label ?? nothing}
      .sizes=${args.sizes}
    ></ds-data-views-pagination>`;

/** The query the stories without scripts start on: the second page. */
const pageTwo = "page=2&size=5";

/** The query the filtered story starts on: failed machines only. */
const onlyFailed = "status=failed&page=1&size=5";

/**
 * In a composition: the part pages the root's provider and speaks its words.
 */
export const InAComposition: Story = {
  name: "In a composition",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: "page=1&size=5",
    render: composition,
  }),
  decorators: [withMachineRoot({ query: "page=1&size=5" })],
  render: renderComposed,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–5 out of 12 machines",
      ),
    );
    await expect(canvas.getByText("of 3 pages")).toBeInTheDocument();
  },
};

/**
 * A filtered total: the provider starts on a query keeping only failed
 * machines, the source counts three, and the part offers the one page they
 * fill. The total it shows is always the current query's.
 */
export const AFilteredTotal: Story = {
  name: "A filtered total",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: onlyFailed,
    render: composition,
  }),
  decorators: [withMachineRoot({ query: onlyFailed })],
  render: renderComposed,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "Showing 1–3 out of 3 machines",
      ),
    );
    await expect(canvas.getByText("of 1 page")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Next page" }),
    ).toBeDisabled();
  },
};

/**
 * No JavaScript, with an address: the server stands on the request. Each
 * reachable page is a link, and the page size and the page sit in GET forms
 * with their submits. The story shows the server's markup in a frame that
 * runs no script, and there the page each of them leads to.
 */
export const NoJavaScriptHref: Story = {
  name: "No JavaScript, with an address",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    request: `/machines?${pageTwo}`,
    render: composition,
  }),
  loaders: [
    loadServerPage(
      serverPages,
      "href",
      () => import("./DataViewsPagination.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The pagination, with an address", {
      follow: page.follow,
    }),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(
      canvas.getByRole("link", { name: "Next page" }),
    ).toHaveAttribute("href", "/machines?page=3&size=5");
    await expect(
      canvas.getByRole("combobox", { name: "Page" }),
    ).toHaveAttribute("name", "page");
  },
};

/**
 * No JavaScript, in memory: nothing to lead to. The selects show the page
 * and the size with no name and no submit, and the four page buttons wait
 * for scripts. The frame's browser has scripting on and has started none:
 * with scripting off, the stylesheet hides the buttons.
 */
export const NoJavaScriptMemory: Story = {
  name: "No JavaScript, memory",
  parameters: showCode({
    elements: ELEMENTS,
    declarations: columnsCode,
    query: pageTwo,
    render: composition,
  }),
  loaders: [
    loadServerPage(
      serverPages,
      "memory",
      () => import("./DataViewsPagination.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The pagination, in memory", {
      follow: page.follow,
      scripting: "waiting",
    }),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
    const page = canvas.getByRole("combobox", { name: "Page" });
    await expect(page).toHaveValue("2");
    await expect(page).not.toHaveAttribute("name");
    for (const name of [
      "First page",
      "Previous page",
      "Next page",
      "Last page",
    ]) {
      await expect(canvas.getByRole("button", { name })).toBeVisible();
    }
  },
};
