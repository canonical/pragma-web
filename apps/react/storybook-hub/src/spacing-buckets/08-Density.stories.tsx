import { SideNavigation } from "@canonical/react-ds-app";
import { Badge, Button, Chip, Tabs } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MixedDataTable } from "./MixedDataTable.js";
import {
  BucketPage,
  bucketStory,
  DesktopFrame,
  Peer,
  Row,
  type Tier,
} from "./measure.js";

const meta = {
  title: "Spacing buckets/08 Density",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const bodyType = {
  fontSize: "var(--ds-typography-body-font-size)",
  lineHeight: "var(--ds-typography-body-line-height)",
};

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
 * Compare the independent Chip indicator standalone and in two placements.
 * Standalone text aligns to the body reference, and a navigation Chip
 * aligns to its row label. The bare table is a row-fit diagnostic.
 * Its guides mark the row edges, the ticks mark each cell's baseline,
 * and the orange bands show the Chip's clearance. The fit remains open.
 * A standalone Badge aligns with the body reference and keeps its compact
 * painted size. A static Badge beside a tab label keeps the tab's own baseline
 * and height.
 * Chips are not supported in tabs.
 */
export const Density: Story = {
  name: "08 Density",
  render: () => (
    <BucketPage
      rule="An approved parent placement automatically selects dense spacing for eligible controls."
      why="An eligible control outside that placement and an ineligible control inside it each use their product default. Chip and Badge are always dense in supported placements."
    >
      {(tier) => (
        <>
          <h3 className="h5">Eligible text button</h3>
          <Row>
            <Peer name="Standalone · product default" target="button">
              <Button>Edit</Button>
            </Peer>
            <Peer name="Native cell · automatically dense" target="button">
              <table aria-label="Native cell placement" style={bodyType}>
                <tbody>
                  <tr>
                    <td>
                      <Button>Edit</Button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </Peer>
          </Row>
          <MixedDataTable badgeInChip />
          <h3 className="h5">Always-dense indicators</h3>
          <p>
            The navigation guide follows the Machines label. The bare table
            shows Chip clearance, with row fit still open.
          </p>
          <h4 className="h5">Chip</h4>
          <Row>
            <Peer name="Body text">
              <p>Body text</p>
            </Peer>
            <Peer name="Chip, standalone" target=".chip">
              <Chip value="24.04" />
            </Peer>
            <Peer
              name="Chip, navigation slot"
              target=".side-navigation .chip"
              gridReference=".side-navigation-label"
            >
              <Navigation tier={tier} />
            </Peer>
            <Peer
              name="Chip, table cell (row fit open in a bare table)"
              measure="block fit"
              target="td .chip"
            >
              <table style={bodyType}>
                <tbody>
                  <tr>
                    <th scope="row">Release</th>
                    <td>Noble Numbat</td>
                  </tr>
                  <tr>
                    <th scope="row">Version</th>
                    <td>
                      <Chip value="24.04" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </Peer>
          </Row>
          <h4 className="h5">Badge</h4>
          <Row>
            <Peer name="Body text">
              <p>Body text</p>
            </Peer>
            <Peer name="Badge, standalone" target=".badge-label, .badge">
              <Badge value={42} className="spacing-text-seat" />
            </Peer>
            <Peer
              name="Badge, static tab indicator"
              target=".tabs-item:last-child .tabs-link, .tabs-indicator .badge"
            >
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
