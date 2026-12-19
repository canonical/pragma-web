import { Card, Chip, Tile } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MAASNavigation } from "./componentStories.js";
import { BucketPage, bucketStory, DesktopFrame, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-01-insets-01-06-surface-padding",
  title: "Spacing buckets/01 Insets/01.06 Surface padding",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Surfaces: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="A surface owns its content padding."
      why="Compare the standard inset and the panel inset."
    >
      {(tier) => (
        <Row>
          <Peer
            name="Card (standard)"
            measure="block inline gaps"
            target=".card, .card > *"
            controlField="20rem"
          >
            <div className="grid">
              <Card>
                <Card.Header>
                  <h4>Ubuntu 24.04 LTS</h4>
                </Card.Header>
                <Card.Content>
                  <p className="p">Ten years of security maintenance.</p>
                </Card.Content>
                <Card.Footer>
                  <Chip value="LTS" />
                </Card.Footer>
              </Card>
            </div>
          </Peer>
          <Peer
            name="Tile (standard)"
            measure="block inline gaps"
            target=".tile"
            controlField="16rem"
          >
            <Tile>
              <Tile.Header>
                <h5>Tile header</h5>
              </Tile.Header>
              <Tile.Content>
                <p className="p">The tile content area.</p>
              </Tile.Content>
            </Tile>
          </Peer>
          <Peer
            name="SideNavigation (panel)"
            measure="inline"
            target=".side-navigation-content .side-navigation-item > .row"
          >
            <DesktopFrame title="SideNavigation" className={tier} rail>
              <MAASNavigation />
            </DesktopFrame>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
