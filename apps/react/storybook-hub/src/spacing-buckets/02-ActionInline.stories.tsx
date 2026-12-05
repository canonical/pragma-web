import { Button, Chip, Tabs } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/02 Action inline",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const noop = (): void => undefined;

/**
 * A Button first, then the peers that share its inline inset: a Button with a
 * leading icon and a tab, then static, dismissible and clickable Chips for
 * comparison. The blue bands are each peer's inline insets: the action inset
 * on both edges, and the field inset on a Chip. A
 * leading icon adds a mark, not padding; icon-only Buttons are square and take
 * no part. Pragma ships no horizontal top navigation, so none is shown.
 */
export const ActionInline: Story = {
  name: "02 Action inline",
  render: () => (
    <BucketPage
      rule="Buttons and tabs keep the action inset on both inline edges, including when a Button gains a leading icon; an icon-only Button stays square. Chips take the field inset instead."
      why="Buttons and tabs frame their label the same way, so they share one inline inset: 16px on Sites, 12px in Documentation and Applications. A modified Button keeps it. Chips, static or interactive, take the 8px field inset in every tier. Their text shares the row baseline. Field and mark spacing are separate roles."
    >
      {() => (
        <Row>
          <Peer measure="inline" name="Button">
            <Button>Save</Button>
          </Peer>
          <Peer measure="inline" name="Button, leading icon">
            <Button icon="edit">Edit</Button>
          </Peer>
          <Peer measure="inline" name="Chip, static" target=".chip > .pill">
            <Chip value="24.04" />
          </Peer>
          <Peer
            measure="inline"
            name="Chip, dismissible"
            target=".chip > .pill"
          >
            <Chip value="Desktop" onDismiss={noop} />
          </Peer>
          <Peer measure="inline" name="Chip, clickable" target=".chip > .pill">
            <Chip value="Server" onClick={noop} />
          </Peer>
          <Peer measure="inline" name="Tabs item" target=".tabs-link">
            <Tabs
              aria-label="Sections"
              currentUrl="#/overview"
              navigationRoot={{
                key: "root",
                items: [
                  { url: "#/overview", label: "Overview" },
                  { url: "#/reviews", label: "Reviews" },
                ],
              }}
            />
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
