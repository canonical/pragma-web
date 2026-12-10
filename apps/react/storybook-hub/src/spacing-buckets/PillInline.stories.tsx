import { Badge, Chip } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-pill-inline",
  title: "Spacing buckets/Insets/Pill inline",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const keepChip = () => undefined;
const badgeInset = {
  "--badge-padding-horizontal": "var(--dimension-050)",
} as CSSProperties;
const row = { flexWrap: "wrap", inlineSize: "100%" } as const;

export const PillInline: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="A regular Chip uses a 0.5rem inline inset."
      why="A trailing Badge sits 0.125rem from the pill edge and 0.25rem from the label. A dismiss control uses the regular pill inset."
    >
      {() => (
        <>
          <Row style={row} useBodyBaseline>
            <Peer
              axis="inline"
              measure="inline"
              name="Chip"
              target=".chip > .pill"
            >
              <Chip value="24.04" />
            </Peer>
            <Peer
              axis="inline"
              measure="inline"
              name="With trailing Badge"
              target=".chip > .pill"
            >
              <Chip value="VM" badge={<Badge value={1} />} />
            </Peer>
            <Peer
              axis="inline"
              measure="inline"
              name="With Badge and dismiss"
              target=".chip > .pill"
            >
              <Chip
                value="VM"
                badge={<Badge value={1} />}
                onDismiss={keepChip}
              />
            </Peer>
          </Row>
          <h3 className="h5">Standalone Badge inset comparison</h3>
          <Row style={row} useBodyBaseline>
            <Peer
              axis="inline"
              measure="inline"
              name="One space · 0.229em"
              target=".badge"
            >
              <Badge value={42} />
            </Peer>
            <Peer
              axis="inline"
              measure="inline"
              name="Quarter rem"
              target=".badge"
            >
              <Badge value={42} style={badgeInset} />
            </Peer>
            <Peer
              axis="inline"
              measure="inline"
              name="Single character"
              target=".badge"
            >
              <Badge value={1} />
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
