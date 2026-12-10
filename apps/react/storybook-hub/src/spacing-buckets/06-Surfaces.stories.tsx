import { SideNavigation } from "@canonical/react-ds-app";
import { Card, Chip, Tile } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  BucketPage,
  bucketStory,
  DesktopFrame,
  Peer,
  Row,
  singleGroupNavigation,
} from "./measure.js";

const meta = {
  id: "spacing-buckets-06-surfaces",
  title: "Spacing buckets/Insets/Surface padding",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Card and Tile use the standard inset. The Card's 8/4/4px section gap
 * (Sites/Docs/Apps) includes a 1px divider, leaving 7/3/3px below it.
 * The rail's 24px gutter puts labels at 48/46/46px. Its block-start is
 * flush and block-end is 0/4/4px. The proof excludes Tooltip, Popover,
 * Modal and SidePanel.
 */
export const Surfaces: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="Surface padding follows surface size: compact edges alias the field and control insets, standard edges alias the action inset, and every panel (Modal, SidePanel, SideNavigation) takes the panel inline inset inline. Modal and SidePanel take the standard surface inset on their block edges; SideNavigation is flush at block-start and takes the compact block inset at block-end."
      why="A surface frames its content the way an action frames its label, so a standard surface pads by the action inset (16px on Sites, 12px in Documentation and Applications), and a compact one by the field and control insets."
    >
      {(tier) => (
        <Row>
          <Peer
            name="Card (standard)"
            measure="block inline gaps"
            target=".card, .card > *"
          >
            <div className="grid" style={{ gridTemplateColumns: "20rem" }}>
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
          >
            <Tile style={{ inlineSize: "16rem" }}>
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
            target=".side-navigation-content"
          >
            <DesktopFrame title="SideNavigation" className={tier}>
              <SideNavigation
                applicationName={tier}
                brand={<span aria-hidden="true">●</span>}
                defaultExpanded
                keyboardShortcut={false}
                currentUrl="#/machines"
                root={singleGroupNavigation(
                  [
                    {
                      url: "#/machines",
                      label: "Machines",
                      icon: "folder",
                    },
                    { url: "#/images", label: "Images", icon: "folder" },
                  ],
                  "Infrastructure",
                )}
              />
            </DesktopFrame>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
