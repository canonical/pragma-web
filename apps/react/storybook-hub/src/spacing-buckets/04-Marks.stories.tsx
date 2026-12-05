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
      rule="A mark sits 8px from its label."
      why="Look between the Edit icon and its label. The orange band marks the 8px gap. Standard icons are 16px on Sites and 14px in Documentation and Applications. The Switch track is 32 × 16px in each tier."
    >
      {(tier) => (
        <Row layout="stack">
          <Peer
            name="Edit icon to label · 8px"
            measure="gaps"
            axis="inline"
            target=".button"
          >
            <Button icon="edit">Edit</Button>
          </Peer>
          <Peer
            name="Checkbox to label · 8px"
            measure="gaps"
            axis="inline"
            target=".field-toggle-control"
          >
            <Form onSubmit={submit} defaultValues={{ agree: true }}>
              <Field name="agree" inputType="checkbox" label="Subscribe" />
            </Form>
          </Peer>
          <Peer
            name="Switch to label · 8px"
            measure="gaps"
            axis="inline"
            target=".field-toggle-control"
          >
            <Form onSubmit={submit} defaultValues={{ live: true }}>
              <Field name="live" inputType="switch" label="Live updates" />
            </Form>
          </Peer>
          <Peer
            name="Disclosure chevron to label · 8px"
            measure="gaps"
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
            name="SideNavigation folder to Machines · 8px"
            measure="gaps"
            axis="inline"
            target=".side-navigation-item > .row"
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
