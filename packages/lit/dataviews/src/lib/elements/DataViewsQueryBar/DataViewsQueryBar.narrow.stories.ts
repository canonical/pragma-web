import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  type BarStoryArgs,
  NARROW_QUERY,
  PHONE_SIZE,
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
  title: "patterns/DataViews/Controls/QueryBar/Narrow",
  tags: ["experimental"],
  component: "ds-data-views-query-bar",
  decorators: [withAppScope],
  // The sheet is a dialog in the top layer, which escapes every container,
  // so each docs preview gets its own frame.
  parameters: {
    docs: { story: { inline: false, iframeHeight: "560px" } },
  },
} satisfies Meta<BarStoryArgs>;

export default meta;
type Story = StoryObj<BarStoryArgs>;

/**
 * Narrow: below a container width of 37.5rem the chips give way to the
 * search-only entry and a summary button, "Filters, 2 applied", which
 * opens the sheet: the applied chips, "Add filter" and the filters form,
 * every change applying at once, behind which the rows update. The bar
 * stands at a phone's width.
 */
export const Narrow: Story = {
  parameters: showBarCode({ query: NARROW_QUERY, inlineSize: PHONE_SIZE }),
  render: (args) =>
    renderBarMachines(args, { query: NARROW_QUERY, inlineSize: PHONE_SIZE }),
  play: async ({ canvasElement }) => {
    const summary = await queryDeep(canvasElement).findByRole("button", {
      name: "Filters, 2 applied",
    });
    await expect(summary).toBeVisible();
    await expect(summary).toHaveAttribute("command", "show-modal");
  },
};

/**
 * The sheet open: the summary button pressed, then "Add filter",
 * and a field chosen, so the sheet shows its operator step.
 */
export const SheetOpen: Story = {
  name: "The sheet open",
  parameters: showBarCode({ query: NARROW_QUERY, inlineSize: PHONE_SIZE }),
  render: (args) =>
    renderBarMachines(args, { query: NARROW_QUERY, inlineSize: PHONE_SIZE }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    const summary = await canvas.findByRole("button", {
      name: "Filters, 2 applied",
    });
    await expect(summary).toBeVisible();
    await userEvent.click(summary);
    const sheet = within(
      await waitFor(() =>
        canvas.getByRole("dialog", { name: "Filter machines" }),
      ),
    );
    await userEvent.click(sheet.getByRole("button", { name: "Add filter" }));
    await userEvent.click(sheet.getByRole("option", { name: "status" }));
    await expect(
      sheet.getByRole("listbox", { name: "Choose an operator for status" }),
    ).toBeVisible();
  },
};

/**
 * Rows selected: the action bar over the selection stands above
 * the narrow bar, and neither pushes the page wider than the frame.
 */
export const RowsSelected: Story = {
  name: "Rows selected",
  parameters: showBarCode({
    query: NARROW_QUERY,
    inlineSize: PHONE_SIZE,
    prepare: `provider.store.selection.add(["bm-01", "bm-02"]);`,
    above: `<ds-data-views-action-bar>
  <button slot="actions" type="button">Tag</button>
</ds-data-views-action-bar>`,
    selectable: true,
  }),
  render: (args) =>
    renderBarMachines(args, {
      query: NARROW_QUERY,
      inlineSize: PHONE_SIZE,
      selected: ["bm-01", "bm-02"],
    }),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await expect(canvas.getByText("2 machines selected")).toBeVisible();
    await expect(
      await canvas.findByRole("button", { name: "Filters, 2 applied" }),
    ).toBeVisible();
  },
};

/**
 * No JavaScript, with an address: the server's markup at 22.5rem, in a frame
 * that runs no script. The summary button opens the sheet through its
 * invoker command; inside, each chip's remove control and Clear all are
 * links, and Apply submits the filters' GET form, which keeps the search.
 * The page each leads to shows in the frame.
 */
export const NoJavaScriptHref: Story = {
  name: "No JavaScript, with an address",
  parameters: showBarCode({
    request: `/machines?${NARROW_QUERY}&q=web`,
    inlineSize: "22.5rem",
    withTable: false,
  }),
  loaders: [
    loadServerPage(
      serverPages,
      "narrowHref",
      () => import("./DataViewsQueryBar.server.ts?draw"),
    ),
  ],
  render: (_args, { loaded: { page } }) =>
    renderWithoutScripts(page.markup, "The narrow bar, with an address", {
      follow: page.follow,
      // The sheet fills its window, and the window here is the frame.
      minBlockSize: "calc(100vh - 2rem)",
    }),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Filters, 2 applied" }),
    ).toHaveAttribute("command", "show-modal");
  },
};
