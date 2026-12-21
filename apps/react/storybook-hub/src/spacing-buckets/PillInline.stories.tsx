import { Badge, Chip } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-01-insets-01-04-pill-inline",
  title: "Spacing buckets/01 Insets/01.04 Pill inline",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const keepChip = () => undefined;

const pillInsets = {
  axis: "inline",
  measure: "inline",
  target: ".chip > .pill",
} as const;
const badgeInsets = { ...pillInsets, target: ".badge" };

export const PillInline: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="A regular Chip uses a 0.5rem inline inset."
      why="A trailing Badge sits 0.125rem from the pill edge and 0.25rem from the label. The dismiss icon is centered at the trailing edge."
    >
      {() => (
        <>
          <Row useBodyBaseline>
            <Peer {...pillInsets} name="Chip">
              <Chip value="24.04" />
            </Peer>
            <Peer {...pillInsets} name="With trailing Badge">
              <Chip value="VM" badge={<Badge value={1} />} />
            </Peer>
            <Peer {...pillInsets} name="With Badge and dismiss">
              <Chip
                value="VM"
                badge={<Badge value={1} />}
                onDismiss={keepChip}
              />
            </Peer>
          </Row>
          <h3 className="h5">Standalone Badge</h3>
          <Row useBodyBaseline>
            <Peer {...badgeInsets} name="Multi-character count">
              <Badge value={42} />
            </Peer>
            <Peer {...badgeInsets} name="Single character">
              <Badge value={1} />
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
