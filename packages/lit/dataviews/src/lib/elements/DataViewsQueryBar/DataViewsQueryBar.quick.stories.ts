import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, userEvent, waitFor } from "storybook/test";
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
  renderWithoutScripts,
} from "../../../storybook/index.js";
import serverPages from "./DataViewsQueryBar.server.ts?server";
import "./index.js";

const meta = {
  title: "patterns/DataViews/Controls/QueryBar/Quick filters",
  tags: ["experimental"],
  component: "ds-data-views-query-bar",
  decorators: [withAppScope],
  // The panels are popovers in the top layer, which escape every container,
  // so each docs preview gets its own frame.
  parameters: {
    docs: { story: { inline: false, iframeHeight: "560px" } },
  },
} satisfies Meta<BarStoryArgs>;

export default meta;
type Story = StoryObj<BarStoryArgs>;

/**
 * Quick filters beside the field: the status as words, one at a time after
 * "All"; the tags as words too, several at once; the pool, the memory and
 * the owner each as a filter button opening its panel. Each word and each
 * tick applies at once, a step of the frame's history; the chips and the
 * quick filters show one query. The pool's panel narrows its twelve pools
 * with a search.
 */
export const QuickFilters: Story = {
  name: "Quick filters",
  args: {
    quickFilters: [
      "status",
      { field: "tags", arrangement: "words" },
      "pool",
      "memory",
      "owner",
    ],
  },
  parameters: showBarCode({
    names: ["type DataViewsQueryBarProps"],
    core: ["createWindowNavigation"],
    navigation: "createWindowNavigation()",
    facets: ["status", "tags", "pool"],
    declarations: `// These machines' collection has a pool too: a choice of twelve.
const quickFilters: DataViewsQueryBarProps["quickFilters"] = [
  "status",
  { field: "tags", arrangement: "words" },
  "pool",
  "memory",
  "owner",
];`,
    bar: `<ds-data-views-query-bar
  .quickFilters=\${quickFilters}
></ds-data-views-query-bar>`,
  }),
  render: (args) =>
    renderBarMachines(args, { withPools: true, withHistory: true }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await waitFor(() => expect(canvas.getAllByRole("row").length - 1).toBe(50));
    await expect(canvas.getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(canvas.getByRole("button", { name: "pool" })).toHaveAttribute(
      "aria-haspopup",
      "dialog",
    );
  },
};

/**
 * A quick filter whose clause excludes: the button shows the exclusion
 * mark before its count, and its name says "none of 2".
 */
export const Exclusion: Story = {
  args: { quickFilters: [{ field: "status", arrangement: "button" }] },
  parameters: showBarCode({
    names: ["type DataViewsQueryBarProps"],
    query: "status__isNone=broken&status__isNone=ready",
    declarations: `const quickFilters: DataViewsQueryBarProps["quickFilters"] = [
  { field: "status", arrangement: "button" },
];`,
    bar: `<ds-data-views-query-bar
  .quickFilters=\${quickFilters}
></ds-data-views-query-bar>`,
  }),
  render: (args) =>
    renderBarMachines(args, {
      query: "status__isNone=broken&status__isNone=ready",
    }),
  play: async ({ canvasElement }) => {
    const trigger = await queryDeep(canvasElement).findByRole("button", {
      name: "status, none of 2",
    });
    await userEvent.click(trigger);
    await waitFor(() =>
      expect(trigger).toHaveAttribute("aria-expanded", "true"),
    );
  },
};

/**
 * No JavaScript, with an address: the quick filters in the server's markup,
 * in a frame that runs no script. Each status word is a link to the query
 * with its condition set or removed; the tags' and the owner's panels are
 * GET forms whose Apply keeps the search and every other clause. The page a
 * word or a form leads to shows in the frame.
 */
export const NoJavaScriptHref: Story = {
  name: "No JavaScript, with an address",
  args: { quickFilters: ["status", "tags", "owner"] },
  parameters: showBarCode({
    request: "/machines?status=deployed&memory__gte=8192&q=web",
    bar: `<ds-data-views-query-bar
  .quickFilters=\${["status", "tags", "owner"]}
></ds-data-views-query-bar>`,
    withTable: false,
  }),
  loaders: [
    loadServerPage(
      serverPages,
      "quickHref",
      () => import("./DataViewsQueryBar.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The quick filters, with an address", {
      follow: page.follow,
      minBlockSize: PANEL_SIZE,
    }),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(
      canvas.getByRole("link", { name: "ready" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("link", { name: "deployed" }),
    ).toHaveAttribute("aria-current", "true");
  },
};

/**
 * No JavaScript, memory: quick filters. Nothing to lead to: the words are
 * text, the current one still marked; the tags' popover still opens, and
 * its controls, with no name, work once scripts run.
 */
export const NoJavaScriptMemory: Story = {
  name: "No JavaScript, memory",
  args: { quickFilters: ["status", "tags"] },
  parameters: showBarCode({
    query: "status=deployed&q=web",
    bar: `<ds-data-views-query-bar
  .quickFilters=\${["status", "tags"]}
></ds-data-views-query-bar>`,
    withTable: false,
  }),
  loaders: [
    loadServerPage(
      serverPages,
      "quickMemory",
      () => import("./DataViewsQueryBar.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The quick filters, in memory", {
      follow: page.follow,
      minBlockSize: PANEL_SIZE,
    }),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
    await expect(
      canvas.getByText("deployed", {
        selector: '.ds.filter-options [aria-current="true"]',
      }),
    ).toBeInTheDocument();
  },
};
