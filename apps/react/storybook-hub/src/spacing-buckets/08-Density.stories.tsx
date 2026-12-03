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
 * The same Chip standalone and in two allowed parents. A Chip is always
 * dense: standalone, in a navigation row's slot or in any table cell it has
 * no block padding, so it is one body line (no blue bands).
 * In the table, the guides mark each row's edges, the
 * ticks each cell's own baseline, and the orange bands the Chip's clearance
 * to its cell. A row whose cells share a baseline draws it as a guide; where
 * they differ, the header's baseline is drawn as a labelled reference. This is
 * a bare table: its cells carry no design-system padding, so the Chip row
 * stands taller than the text row and its middle-aligned header misses the
 * Chip's baseline. That fit is the table owner's and stays open. A static
 * Badge beside a tab label sets its text at the body size, in a circle
 * 0.125rem larger than 1em, on the label's baseline, and never grows the tab;
 * it does not respond to density. Chips are not
 * supported in tabs.
 */
export const Density: Story = {
  name: "08 Density",
  render: () => (
    <BucketPage
      rule="An allowed parent context forces dense spacing for every member of the density bucket in that placement. Outside the allowed parents, members use their product default and cannot opt into density."
      why="Navigation rows and table cells are read as one set, so their boxed members tighten with the row. A Chip is always dense, standalone or nested: one body line tall with no block padding and the field inset."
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
            <Peer name="Chip, navigation slot" target=".side-navigation .chip">
              <Navigation tier={tier} />
            </Peer>
            <Peer
              name="Chip, table cell (row fit open in a bare table)"
              measure="block fit"
              target="td .chip"
            >
              <table>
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
          <Row>
            <Peer name="Badge, standalone" target=".badge">
              <Badge value={42} />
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
