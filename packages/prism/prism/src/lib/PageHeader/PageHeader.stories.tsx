import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  arabicNote,
  bareNote,
  blankNote,
  button,
  buttonIcon,
  longNote,
  noteA,
  ThingStory,
} from "../../testing/graph/index.js";
import PageHeader from "./PageHeader.js";
import PageHeaderView from "./PageHeaderView.js";
import type { PageHeaderViewProps } from "./types.js";

const meta = {
  title: "Projections/PageHeader",
  component: ThingStory,
  args: { id: button.uri, draw: (node) => <PageHeader node={node} /> },
} satisfies Meta<typeof ThingStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Location, version, status and description; no parent. */
export const WithoutParent: Story = {};

/** A subcomponent under its component. */
export const WithParent: Story = { args: { id: buttonIcon.uri } };

/** Two notes that name each other as parent: the walk stops. */
export const ParentCycle: Story = { args: { id: noteA.uri } };

/** Label and category alone. */
export const WithoutOptionalSlots: Story = { args: { id: bareNote.uri } };

/** A label with no text: the heading names the thing by its compact name. */
export const BlankLabel: Story = { args: { id: blankNote.uri } };

/** A long label and description wrap. */
export const LongLabel: Story = { args: { id: longNote.uri } };

/** In a right-to-left language. */
export const RightToLeft: Story = { args: { id: arabicNote.uri, lang: "ar" } };

function BlockHeader({ children, ...props }: PageHeaderViewProps) {
  return (
    <PageHeaderView {...props}>
      <p>Drawn for every block.</p>
      {children}
    </PageHeaderView>
  );
}

/** A site's header for its blocks, adding its own part. */
export const Override: Story = {
  args: { overrides: { "ds:UIBlock": { header: BlockHeader } } },
};
