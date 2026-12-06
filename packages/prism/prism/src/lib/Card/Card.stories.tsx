import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  arabicNote,
  bareNote,
  button,
  buttonIcon,
  longNote,
  ThingStory,
  textColour,
} from "../../testing/graph/index.js";
import Card from "./Card.js";
import CardView from "./CardView.js";
import type { CardViewProps } from "./types.js";

const meta = {
  title: "Projections/Card",
  component: ThingStory,
  args: {
    id: button.uri,
    draw: (node) => (
      <div className="grid intrinsic">
        <Card node={node} />
      </div>
    ),
  },
} satisfies Meta<typeof ThingStory>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Every slot: location, description, version, status and three facts. */
export const EverySlot: Story = {};

/** A subcomponent: location and status, no version, no facts. */
export const SomeSlots: Story = { args: { id: buttonIcon.uri } };

/** A token: one fact, no description. */
export const FactsOnly: Story = { args: { id: textColour.uri } };

/** Label and category alone. */
export const WithoutOptionalSlots: Story = { args: { id: bareNote.uri } };

/** A long label and description wrap inside the card. */
export const LongLabel: Story = { args: { id: longNote.uri } };

/** In a right-to-left language. */
export const RightToLeft: Story = { args: { id: arabicNote.uri, lang: "ar" } };

function SwatchCard({ children, ...props }: CardViewProps) {
  return (
    <CardView {...props}>
      <p>Drawn for tokens: a swatch would go here.</p>
      {children}
    </CardView>
  );
}

/** A site's card for tokens, adding its own part inside the plain card. */
export const Override: Story = {
  args: {
    id: textColour.uri,
    overrides: { "ds:Token": { card: SwatchCard } },
  },
};
