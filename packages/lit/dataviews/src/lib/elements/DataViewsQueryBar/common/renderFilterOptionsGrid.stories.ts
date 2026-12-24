import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { renderBlock } from "../../../../storybook/blocks/index.js";
import { withAppScope } from "../../../../storybook/decorators/index.js";
import {
  renderStatusWords,
  renderTagWords,
} from "../../../../storybook/words/index.js";
import renderFilterOptions from "./renderFilterOptions.js";
import renderFilterOptionsGrid from "./renderFilterOptionsGrid.js";

const meta = {
  title: "components/FilterOptions/Grid",
  tags: ["experimental"],
  decorators: [withAppScope],
} satisfies Meta;

export default meta;
type Story = StoryObj;

/**
 * Several filters, one a line: the names in a fixed column, the words of
 * each starting on one edge. Narrow the frame to stack them.
 */
export const Default: Story = {
  render: () =>
    renderBlock((context) =>
      renderFilterOptionsGrid([
        renderStatusWords(context, "deployed"),
        renderTagWords(context),
        renderFilterOptions({
          id: "owner",
          label: "Owner",
          scripted: context.scripted,
          options: ["Any", "Has an owner", "No owner"].map((value) => ({
            value,
            label: value,
            current: value === "Any",
            onSelect: () => undefined,
          })),
        }),
      ]),
    ),
};
