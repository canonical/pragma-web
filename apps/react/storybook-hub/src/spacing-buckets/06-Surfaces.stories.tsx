import { SideNavigation } from "@canonical/react-ds-app";
import { Card, Chip, Tile } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, DesktopFrame, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/06 Surfaces",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Standard surfaces (Card, Tile) and a persistent panel (SideNavigation),
 * each measured where the surface owns its padding (blue) and the gaps
 * between its sections (orange). The Card pads both block edges with the
 * standard surface inset and puts one baseline unit between its sections
 * (8px on Sites, 4px in Documentation and Applications); a divider and the
 * space after it make that unit, including the 1px, so the footer pads 7/3/3px
 * below its divider. The sections carry the inline inset. The rail's gutter
 * is the panel inline inset (24px in every tier), so its labels start 48px
 * (Sites) or 46px in. Its block-start edge is flush (0) and its block-end
 * edge takes the compact block inset (0/4/4px). Tooltip,
 * Popover, Modal and SidePanel are members too; they render in the top layer,
 * so they are not measured here.
 */
export const Surfaces: Story = {
  name: "06 Surfaces",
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
                root={{
                  key: "root",
                  items: [
                    {
                      key: "group",
                      label: "Infrastructure",
                      items: [
                        {
                          url: "#/machines",
                          label: "Machines",
                          icon: "folder",
                        },
                        { url: "#/images", label: "Images", icon: "folder" },
                      ],
                    },
                  ],
                }}
              />
            </DesktopFrame>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
