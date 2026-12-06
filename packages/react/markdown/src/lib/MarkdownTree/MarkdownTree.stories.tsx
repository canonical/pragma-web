import { readMarkdown } from "@canonical/markdown-core";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { storyComponents, tagDocument } from "../Markdown/fixtures.js";
import MarkdownTree from "./MarkdownTree.js";
import type { MarkdownTreeProps } from "./types.js";

/** A tree read when the text was saved, and stored as JSON. */
const storedTree = JSON.stringify(
  readMarkdown(tagDocument, { tags: Object.keys(storyComponents) }).tree,
);

const meta = {
  title: "MarkdownTree",
  component: MarkdownTree,
} satisfies Meta<MarkdownTreeProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A tree read ahead of time, as when the text was saved, read back from
 * storage and drawn with no parser.
 */
export const TreeReadAheadOfTime: Story = {
  args: { tree: JSON.parse(storedTree), components: storyComponents },
};
