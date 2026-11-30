import { SideNavigation } from "@canonical/react-ds-app";
import { Badge, Chip, Tabs } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, DesktopFrame, Peer, Row, type Tier } from "./measure.js";

const meta = {
  title: "Spacing buckets/08 Density",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const Navigation = ({ tier }: { readonly tier: Tier }) => (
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
            items: [
              {
                url: "#/machines",
                label: "Machines",
                icon: "folder",
                slot: <Chip value="12" />,
              },
            ],
          },
        ],
      }}
    />
  </DesktopFrame>
);

/**
 * The same Chip standalone and in two allowed parents. A static Chip in a
 * navigation row's slot takes the dense block inset (the blue bands shrink,
 * the row keeps its control height). Every table cell should do the same, but Pragma
 * React's cell binding is an open repair, so the Chip in a cell still measures
 * at its standalone size. A static Badge beside a tab label keeps its own
 * invariant type and fit; Chips are not supported in tabs.
 */
export const Density: Story = {
  name: "08 Density",
  render: () => (
    <BucketPage
      rule="An allowed parent context forces dense spacing for every member of the density bucket in that placement. Outside the allowed parents, members use their product default and cannot opt into density."
      why="Navigation rows and table cells are read as one set, so the static content inside them tightens with the row; the same Chip standing alone keeps its default block padding."
    >
      {(tier) => (
        <>
          <Row>
            <Peer name="Body text">
              <p>Body text</p>
            </Peer>
            <Peer name="Chip, standalone" target=".chip">
              <Chip value="24.04" />
            </Peer>
            <Peer
              name="Chip, navigation slot (dense)"
              target=".side-navigation .chip"
            >
              <Navigation tier={tier} />
            </Peer>
            <Peer
              name="Chip, table cell: not yet implemented in Pragma React; table cells should make Chip dense (open repair)"
              target=".chip"
            >
              <table>
                <tbody>
                  <tr>
                    <td>
                      <Chip value="24.04" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </Peer>
          </Row>
          <Row>
            <Peer name="Badge, standalone" target=".badge">
              <Badge value={42} />
            </Peer>
            <Peer name="Badge, static tab indicator" target=".tabs-link">
              <Tabs
                aria-label="Sections"
                currentUrl="#/overview"
                navigationRoot={{
                  key: "root",
                  items: [
                    { url: "#/overview", label: "Overview" },
                    {
                      url: "#/machines",
                      label: "Machines",
                      slot: <Badge value={42} />,
                    },
                  ],
                }}
              />
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
