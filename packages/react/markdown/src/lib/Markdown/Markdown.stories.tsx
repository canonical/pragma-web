import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  fallbackDocument,
  plainDocument,
  storyComponents,
  tagDocument,
} from "./fixtures.js";
import Markdown from "./Markdown.js";
import type { MarkdownProps } from "./types.js";

const meta = {
  title: "Markdown",
  component: Markdown,
} satisfies Meta<MarkdownProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Plain Markdown: the components map has no capitalised key. */
export const PlainMarkdown: Story = {
  args: { source: plainDocument },
};

/**
 * Markdown with tags: the capitalised keys of the components map, `Callout`
 * and `Counter`, are the tags the text may use.
 */
export const WithTags: Story = {
  args: { source: tagDocument, components: storyComponents },
};

/**
 * A text with a problem in its tags (here a raw `<kbd>`) is drawn as plain
 * Markdown, silently. `readMarkdown` returns the problem.
 */
export const FallsBackToPlainMarkdown: Story = {
  args: { source: fallbackDocument, components: storyComponents },
};
