import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { expect, userEvent } from "storybook/test";
import { renderBlock } from "../../../../storybook/blocks/index.js";
import {
  withAppScope,
  withRightToLeft,
} from "../../../../storybook/decorators/index.js";
import {
  findFramedPage,
  queryDeep,
  renderWithoutScripts,
} from "../../../../storybook/index.js";
import {
  renderStatusWords,
  renderTagWords,
  STATUSES,
} from "../../../../storybook/words/index.js";
import serverBlocks from "./blocks.server.ts?server";
import renderFilterOptions from "./renderFilterOptions.js";
import renderFilterOptionsGrid from "./renderFilterOptionsGrid.js";

const meta = {
  title: "components/FilterOptions",
  tags: ["experimental"],
  decorators: [withAppScope],
} satisfies Meta;

export default meta;
type Story = StoryObj;

/**
 * One value at a time: choosing a word makes it current, and "All" clears
 * the filter. Each count follows its word.
 */
export const Single: Story = {
  render: () => renderBlock((context) => renderStatusWords(context)),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^ready\s?,\s?4$/ }),
    );
    await expect(
      canvas.getByRole("button", { name: /^ready\s?,\s?4$/ }),
    ).toHaveAttribute("aria-current", "true");
    await expect(
      canvas.getByRole("button", { name: "All" }),
    ).not.toHaveAttribute("aria-current");
  },
};

/** Several values at once: each word toggles, and says it is pressed. */
export const Multiple: Story = {
  render: () => renderBlock(renderTagWords),
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "ex-ssd" }));
    await expect(
      canvas.getByRole("button", { name: "ex-gpu" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByRole("button", { name: "ex-ssd" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

/** The current word stands out by weight as well as colour. */
export const Current: Story = {
  render: () =>
    renderBlock((context) => renderStatusWords(context, "deployed")),
};

/**
 * With an address, each word is a link to the query with its condition set
 * or removed, so it works before scripts run.
 */
export const Links: Story = {
  render: () =>
    renderBlock(({ scripted }) =>
      renderFilterOptions({
        id: "status",
        label: "Status",
        scripted,
        options: [
          { value: "All", label: "All", current: false, href: "?" },
          ...STATUSES.map(({ value, count }) => ({
            value,
            label: value,
            count,
            current: value === "deployed",
            href: `?status=${value}`,
          })),
        ],
      }),
    ),
};

/**
 * Before scripts run, with no address to lead to: the words are text, the
 * current one still marked, and they work once scripts run.
 */
export const Inert: Story = {
  render: () =>
    renderWithoutScripts(
      serverBlocks.inertWords ?? "",
      "The words, before scripts run",
      { scripting: "waiting" },
    ),
  play: async ({ canvasElement }) => {
    const canvas = await findFramedPage(canvasElement);
    await expect(canvas.queryAllByRole("button")).toHaveLength(0);
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
  },
};

/**
 * While an exclusion applies, the name carries its words, "none of 1", and
 * the exclusion mark, and the excluded value shows the mark too.
 */
export const Excluded: Story = {
  render: () =>
    renderBlock(({ scripted }) =>
      renderFilterOptions({
        id: "status",
        label: "Status",
        condition: "exclusion",
        appliedLabel: "none of 1",
        scripted,
        options: [
          {
            value: "",
            label: "All",
            current: false,
            onSelect: () => undefined,
          },
          ...STATUSES.map(({ value }) => ({
            value,
            label: value,
            current: false,
            excludedLabel:
              value === "broken" ? `${value}, excluded` : undefined,
            onSelect: () => undefined,
          })),
        ],
      }),
    ),
  play: async ({ canvasElement }) => {
    await expect(
      queryDeep(canvasElement).getByRole("group", {
        name: "Status, none of 1",
      }),
    ).toBeInTheDocument();
  },
};

/** Right to left, the names stand on the right and the words wrap leftward. */
export const RightToLeft: Story = {
  name: "Right to left",
  decorators: [withRightToLeft],
  render: () =>
    renderBlock((context) =>
      renderFilterOptionsGrid([
        renderStatusWords(context, "deployed"),
        renderTagWords(context),
      ]),
    ),
};
