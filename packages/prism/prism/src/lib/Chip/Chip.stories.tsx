import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  arabicNote,
  bareNote,
  blankNote,
  button,
  buttonIcon,
  longNote,
  ThingStory,
  textColour,
} from "../../testing/graph/index.js";
import Chip from "./Chip.js";
import ChipView from "./ChipView.js";
import type { ChipViewProps } from "./types.js";

const meta = {
  title: "Projections/Chip",
  component: ThingStory,
  args: {
    id: button.uri,
    draw: (node) => (
      <p>
        Start the action with a <Chip node={node} /> in the form.
      </p>
    ),
  },
} satisfies Meta<typeof ThingStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/** In a sentence, linked to the thing's page. */
export const InText: Story = {};

/** A subcomponent, linked through the home route of its ancestor class. */
export const ThroughAncestor: Story = { args: { id: buttonIcon.uri } };

/** A token, whose home route names its class by IRI. */
export const Token: Story = { args: { id: textColour.uri } };

/** A thing whose class has no home route: the label, unlinked. */
export const WithoutPage: Story = { args: { id: bareNote.uri } };

/** Told not to link, as inside a control that handles the choice. */
export const Unlinked: Story = {
  args: {
    draw: (node) => (
      <p>
        <Chip linked={false} node={node} />
      </p>
    ),
  },
};

/** A label with no text: the chip names the thing by its compact name. */
export const BlankLabel: Story = { args: { id: blankNote.uri } };

/** A label longer than the line. */
export const LongLabel: Story = { args: { id: longNote.uri } };

/** In a right-to-left language. */
export const RightToLeft: Story = {
  args: {
    id: arabicNote.uri,
    lang: "ar",
    draw: (node) => (
      <p>
        ابدأ الإجراء باستخدام <Chip node={node} /> في النموذج.
      </p>
    ),
  },
};

function StarredChip(props: ChipViewProps) {
  return (
    <span>
      <ChipView {...props} />
      <span aria-hidden="true">★</span>
    </span>
  );
}

/** A site's chip for its blocks, reusing the plain chip. */
export const Override: Story = {
  args: { overrides: { "ds:UIBlock": { chip: StarredChip } } },
};
