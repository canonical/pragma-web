import { Card, Chip, Tile } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MAASNavigation } from "./componentStories.js";
import { BucketPage, bucketStory, DesktopFrame, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-06-surfaces",
  title: "Spacing buckets/Insets/06 Surface padding",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Card and Tile use the standard inset. The Card's 8/4/4px section gap
 * (Sites/Docs/Apps) includes a 1px divider, leaving 7/3/3px below it.
 * The rail's leading marks set its text keyline, and its rows use the
 * panel inset at inline end. The proof excludes Tooltip, Popover, Modal
 * and SidePanel.
 */
export const Surfaces: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="Compact surfaces use the field and control insets. Standard surfaces use the action inset. Modal and SidePanel use the panel inset on both inline edges. SideNavigation aligns its text after the mark column and uses the panel inset at inline end."
      why="A surface frames its content the way an action frames its label, so a standard surface pads by the action inset (16px on Sites, 12px in Documentation and Applications), and a compact one by the field and control insets."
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
