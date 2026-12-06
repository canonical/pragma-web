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

export const ActionInline: Story = {
  name: "02 Action inline",
  render: () => (
    <BucketPage
      rule="Buttons and tabs use the action inset on both inline edges. Chip uses the field inset."
      why="The field and action insets have equal values in each tier. Blue bands show padding. The Edit icon and its mark gap sit inside the action inset."
    >
      {(tier) => (
        <>
          <h3 className="h5">Field inset · {tier === "site" ? 16 : 12}px</h3>
          <Row layout="stack">
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Static Chip"
              target=".chip > .pill"
            >
              <Chip value="24.04" />
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Clickable Chip"
              target=".chip > .pill"
            >
              <Chip value="Server" onClick={noop} />
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Dismissible Chip"
              target=".chip > .pill"
            >
              <Chip value="Desktop" onDismiss={noop} />
            </Peer>
          </Row>
          <h3 className="h5">Action inset · {tier === "site" ? 16 : 12}px</h3>
          <Row layout="stack">
            <Peer aside axis="inline" measure="inline" name="Button">
              <Button>Save</Button>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Button with leading icon"
            >
              <Button icon="edit">Edit</Button>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Active tab"
              target=".tabs-link[aria-current]"
            >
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
        </>
      )}
    </BucketPage>
  ),
};
