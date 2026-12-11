import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  arabicNote,
  bareNote,
  button,
  longNote,
  ThingStory,
} from "../../testing/graph/index.js";
import Row from "./Row.js";
import RowView from "./RowView.js";
import type { RowViewProps } from "./types.js";

const meta = {
  title: "Projections/Row",
  component: ThingStory,
  args: { id: button.uri, draw: (node) => <Row node={node} /> },
} satisfies Meta<typeof ThingStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Label, linked, then category and status. */
export const WithStatus: Story = {};

/** No status, and no page to link to. */
export const WithoutOptionalSlots: Story = { args: { id: bareNote.uri } };

/** A label longer than the line wraps. */
export const LongLabel: Story = { args: { id: longNote.uri } };

/** In a right-to-left language. */
export const RightToLeft: Story = { args: { id: arabicNote.uri, lang: "ar" } };

/** Unlinked, as in an option of the command palette. */
export const Unlinked: Story = {
  args: { draw: (node) => <Row linked={false} node={node} /> },
};

function BlockRow(props: RowViewProps) {
  return <RowView {...props} style={{ fontStyle: "italic" }} />;
}

/** A site's row for its blocks, reusing the plain row. */
export const Override: Story = {
  args: { overrides: { "ds:UIBlock": { row: BlockRow } } },
};
