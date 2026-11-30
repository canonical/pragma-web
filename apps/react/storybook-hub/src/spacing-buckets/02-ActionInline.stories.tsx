import { Button, Chip, Tabs } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/02 Action inline",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const noop = (): void => undefined;

/**
 * A Button first, then the other pressed actions of the tier. The blue bands
 * are each peer's inline insets: the same action inset on both edges, also
 * when a Button gains a leading icon. Icon-only Buttons are square and take
 * no part. Pragma ships no horizontal top navigation, so none is shown.
 */
export const ActionInline: Story = {
  name: "02 Action inline",
  render: () => (
    <BucketPage
      rule="Pressed actions keep the action inset on both inline edges, including when a Button gains a leading icon."
      why="Buttons, Chips and tabs are all things you press, so they share one inline inset: 16px on Sites, 12px in Documentation and Applications. Field and mark spacing are separate roles."
    >
      {() => (
        <Row>
          <Peer measure="inline" name="Button">
            <Button>Save</Button>
          </Peer>
          <Peer measure="inline" name="Button, leading icon">
            <Button icon="edit">Edit</Button>
          </Peer>
          <Peer measure="inline" name="Chip, static">
            <Chip value="24.04" />
          </Peer>
          <Peer measure="inline" name="Chip, dismissible">
            <Chip value="Desktop" onDismiss={noop} />
          </Peer>
          <Peer measure="inline" name="Chip, clickable">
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
