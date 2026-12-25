import type { ArgTypes, Meta, StoryObj } from "@storybook/web-components-vite";
import { renderBlock } from "../../../../storybook/blocks/index.js";
import { withAppScope } from "../../../../storybook/decorators/index.js";
import { describeOption, showBlockCode } from "../../../../storybook/index.js";
import {
  renderStatusWords,
  renderTagWords,
} from "../../../../storybook/words/index.js";
import renderFilterOptions from "./renderFilterOptions.js";
import renderFilterOptionsGrid from "./renderFilterOptionsGrid.js";

/** What the block is: a function has no docs data of its own to read. */
const INTRODUCTION = `A grid of filters, one per line: each filter's name in a fixed column on the left, its words beside it, so the words of every filter start on one edge. In a narrow container each name stacks above its words.

Private: \`ds-data-views-query-bar\` draws it from the template function \`renderFilterOptionsGrid\`, and no entry of the package exports it. It takes one argument, below.`;

/** The grid's one argument, with no control: its host gives it. */
const OPTIONS = {
  filters: describeOption(
    "unknown",
    "The filters, each drawn by `renderFilterOptions`, one per line: a list of templates.",
    { required: true },
  ),
} satisfies Required<
  ArgTypes<{
    readonly filters: Parameters<typeof renderFilterOptionsGrid>[0];
  }>
>;

const meta = {
  title: "components/FilterOptions/Grid",
  tags: ["experimental"],
  decorators: [withAppScope],
  argTypes: OPTIONS,
  parameters: { docs: { description: { component: INTRODUCTION } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/**
 * Several filters, one a line: the names in a fixed column, the words of
 * each starting on one edge. Narrow the frame to stack them.
 */
export const Default: Story = {
  parameters: showBlockCode(`renderFilterOptionsGrid([
  renderFilterOptions({
    id: "status",
    label: "Status",
    scripted: true,
    options: [
      { value: "", label: "All", current: false, onSelect: clear },
      { value: "deployed", label: "deployed", count: "12", current: true, onSelect: () => choose("deployed") },
      { value: "ready", label: "ready", count: "4", current: false, onSelect: () => choose("ready") },
    ],
  }),
  renderFilterOptions({
    id: "tags",
    label: "Tags",
    multiple: true,
    scripted: true,
    options: [
      { value: "ex-gpu", label: "ex-gpu", current: true, onSelect: () => toggle("ex-gpu") },
      { value: "ex-nvme", label: "ex-nvme", current: false, onSelect: () => toggle("ex-nvme") },
    ],
  }),
])`),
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
