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
  singleGroupNavigation,
  type Tier,
} from "./measure.js";

const meta = {
  id: "spacing-buckets-08-density",
  title: "Spacing buckets/Layout/Density by placement",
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
      root={singleGroupNavigation([
        {
          url: "#/machines",
          label: "Machines",
          icon: "folder",
          slot: <Chip value="12" />,
        },
      ])}
    />
  </DesktopFrame>
);

/**
 * Standalone Chip and Badge text align to the body baseline. Badge paint
 * stays compact. A navigation Chip aligns to its row label. The bare table
 * shows row edges, cell baselines and clearance. Shorter row fit stays open.
 * A static Badge preserves tab baseline and height. Tabs exclude Chips.
 */
export const Density: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="An approved parent placement automatically selects dense spacing for eligible controls."
      why="An eligible control outside that placement and an ineligible control inside it each use their product default. Chip and Badge are always dense in supported placements."
    >
      {(tier, label) => (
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
          <p>Chip fit in a shorter native table row remains open.</p>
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
            {[true, false].map((withBadge) => (
              <Peer
                key={withBadge ? "badge" : "plain"}
                name={
                  withBadge
                    ? "Badge, static tab indicator"
                    : "Tabs without an indicator"
                }
                target=".tabs-item:last-child .tabs-link, .tabs-indicator .badge"
              >
                <Tabs
                  aria-label={`${label} tabs ${withBadge ? "with a Badge indicator" : "without an indicator"}`}
                  currentUrl="#/overview"
                  navigationRoot={{
                    key: "root",
                    items: [
                      { url: "#/overview", label: "Overview" },
                      {
                        url: "#/machines",
                        label: "Machines",
                        slot: withBadge ? <Badge value={42} /> : undefined,
                      },
                    ],
                  }}
                />
              </Peer>
            ))}
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
