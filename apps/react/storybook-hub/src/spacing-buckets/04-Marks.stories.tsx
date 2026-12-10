import { SideNavigation } from "@canonical/react-ds-app";
import { Accordion, Button } from "@canonical/react-ds-global";
import { Field, Form } from "@canonical/react-ds-global-form";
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
  id: "spacing-buckets-04-marks",
  title: "Spacing buckets/Gaps/Mark to label",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const submit = (): void => undefined;
const markGap = { measure: "mark gap", axis: "inline" } as const;

export const Marks: Story = {
  name: "Examples",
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
          <Peer {...markGap} name="Edit icon to label" target=".button">
            <Button icon="edit">Edit</Button>
          </Peer>
          <Peer
            {...markGap}
            name="Checkbox to label"
            target=".field-toggle-control"
          >
            <Form onSubmit={submit} defaultValues={{ agree: true }}>
              <Field name="agree" inputType="checkbox" label="Subscribe" />
            </Form>
          </Peer>
          <Peer
            {...markGap}
            name="Switch to label"
            target=".field-toggle-control"
          >
            <Form onSubmit={submit} defaultValues={{ live: true }}>
              <Field name="live" inputType="switch" label="Live updates" />
            </Form>
          </Peer>
          <Peer
            {...markGap}
            name="Disclosure chevron to label"
            target="summary"
          >
            <Accordion>
              <Accordion.Item heading="Release notes">
                <p>Details</p>
              </Accordion.Item>
            </Accordion>
          </Peer>
          <Peer
            {...markGap}
            name="SideNavigation folder to Machines"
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
                root={singleGroupNavigation([
                  {
                    key: "machines",
                    label: "Machines",
                    icon: "folder",
                  },
                ])}
              />
            </DesktopFrame>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
