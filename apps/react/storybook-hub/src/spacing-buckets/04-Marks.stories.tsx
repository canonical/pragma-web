import { SideNavigation } from "@canonical/react-ds-app";
import { Accordion, Button } from "@canonical/react-ds-global";
import { Field, Form } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, bucketStory, DesktopFrame, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/04 Marks",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const submit = (): void => undefined;

export const Marks: Story = {
  name: "04 Marks",
  render: () => (
    <BucketPage
      rule={
        <>
          <code>spacing.gap.mark.inline</code> sets the mark gap to 8px.
        </>
      }
      why="Magenta ticks mark the ends of the orange gap band. Horizontal ticks identify text baselines. Standard icons are 16px on Sites and 14px in Documentation and Applications. The Switch track is 32 × 16px in each tier."
    >
      {(tier) => (
        <Row layout="stack">
          <Peer
            name="Edit icon to label"
            measure="mark gap"
            axis="inline"
            target=".button"
          >
            <Button icon="edit">Edit</Button>
          </Peer>
          <Peer
            name="Checkbox to label"
            measure="mark gap"
            axis="inline"
            target=".field-toggle-control"
          >
            <Form onSubmit={submit} defaultValues={{ agree: true }}>
              <Field name="agree" inputType="checkbox" label="Subscribe" />
            </Form>
          </Peer>
          <Peer
            name="Switch to label"
            measure="mark gap"
            axis="inline"
            target=".field-toggle-control"
          >
            <Form onSubmit={submit} defaultValues={{ live: true }}>
              <Field name="live" inputType="switch" label="Live updates" />
            </Form>
          </Peer>
          <Peer
            name="Disclosure chevron to label"
            measure="mark gap"
            axis="inline"
            target="summary"
          >
            <Accordion>
              <Accordion.Item heading="Release notes">
                <p>Details</p>
              </Accordion.Item>
            </Accordion>
          </Peer>
          <Peer
            name="SideNavigation folder to Machines"
            measure="mark gap"
            axis="inline"
            target=".side-navigation-item > .row"
            gridReference=".side-navigation-label"
          >
            <DesktopFrame
              title="SideNavigation"
              className={tier}
              blockSize="9rem"
              rail
            >
              <SideNavigation
                defaultExpanded
                keyboardShortcut={false}
                root={{
                  key: "root",
                  items: [
                    {
                      key: "group",
                      items: [
                        {
                          key: "machines",
                          label: "Machines",
                          icon: "folder",
                        },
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
