import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { BarStoryArgs } from "../../../../../../storybook/bar/index.js";
import {
  NARROW_QUERY,
  PHONE_SIZE,
  readFrameQuery,
  renderBarWith,
  ServerRenderedBar,
} from "../../../../../../storybook/bar/index.js";
import {
  withAppScope,
  withHeldParts,
} from "../../../../../../storybook/decorators/index.js";
import { holdDeferredParts } from "../../../../../../testing/index.js";
import Component from "./DataViewsQueryBar.js";

const meta = {
  title: "patterns/DataViews/Controls/QueryBar/Narrow",
  tags: ["experimental"],
  component: Component,
  decorators: [withAppScope],
  // The suggestions are a popover in the top layer, which escapes every
  // container, so each docs preview gets its own iframe.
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
  render: renderBarWith({ query: NARROW_QUERY, inlineSize: PHONE_SIZE }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const summary = await canvas.findByRole("button", {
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
  render: renderBarWith({ query: NARROW_QUERY, inlineSize: PHONE_SIZE }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const summary = await canvas.findByRole("button", {
      name: "Filters, 2 applied",
    });
    await expect(summary).toBeVisible();
    await userEvent.click(summary);
    const sheet = within(
      await waitFor(() =>
        within(canvasElement.ownerDocument.body).getByRole("dialog", {
          name: "Filter machines",
        }),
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
 * Before the sheet's walk loads: a press on the summary button waits for
 * it, the button busy and drawn pressed, then opens the sheet with "Add
 * filter" in it.
 */
export const BeforeItsCodeLoads: Story = {
  name: "Before its code loads",
  render: renderBarWith({ query: NARROW_QUERY, inlineSize: PHONE_SIZE }),
  loaders: [() => ({ hold: holdDeferredParts() })],
  decorators: [withHeldParts],
  tags: ["!autodocs"],
  play: async ({ canvasElement, loaded }) => {
    const canvas = within(canvasElement);
    const summary = await canvas.findByRole("button", {
      name: "Filters, 2 applied",
    });
    await userEvent.click(summary);
    await expect(summary).toHaveAttribute("aria-busy", "true");
    const dialog = within(canvasElement.ownerDocument.body).getByRole(
      "dialog",
      { hidden: true },
    );
    await expect(dialog).not.toHaveAttribute("open");
    await loaded["hold"].release();
    await waitFor(() => expect(dialog).toHaveAttribute("open"));
    await expect(summary).not.toHaveAttribute("aria-busy");
    await expect(
      within(dialog).getByRole("button", { name: "Add filter" }),
    ).toBeVisible();
  },
};

/**
 * Rows selected: the action bar over the selection stands above
 * the narrow bar, and neither pushes the page wider than the frame.
 */
export const RowsSelected: Story = {
  name: "Rows selected",
  render: renderBarWith({
    query: NARROW_QUERY,
    inlineSize: PHONE_SIZE,
    selected: ["bm-01", "bm-02"],
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("2 machines selected")).toBeVisible();
    await expect(
      await canvas.findByRole("button", { name: "Filters, 2 applied" }),
    ).toBeVisible();
  },
};

/**
 * No JavaScript, with an address: the server's markup at 22.5rem.
 * The summary button opens the sheet through its invoker command, with no
 * script; inside, each chip's remove control and Clear all are links, and
 * Apply submits the filters' GET form, which keeps the search.
 */
export const NoJavaScriptHref: Story = {
  name: "No JavaScript, with an address",
  render: (args) => (
    <ServerRenderedBar
      {...args}
      inlineSize="22.5rem"
      href={`/machines?${readFrameQuery(`${NARROW_QUERY}&q=web`)}`}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Filters, 2 applied" }),
    ).toHaveAttribute("command", "show-modal");
  },
};
