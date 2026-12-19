import { Button } from "@canonical/react-ds-global";
import { Field, Form } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MAASNavigation, SingleItemAccordion } from "./componentStories.js";
import { BucketPage, bucketStory, DesktopFrame, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-02-gaps-02-01-mark-to-label",
  title: "Spacing buckets/02 Gaps/02.01 Mark to label",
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
      why="Compare the gap between each mark and its label."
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
            name="Radio to label"
            target=".form-choices .option"
          >
            <Form onSubmit={submit} defaultValues={{ choice: "radio" }}>
              <Field
                name="choice"
                inputType="choices"
                label="Choice"
                options={[{ value: "radio", label: "Radio" }]}
              />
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
            <SingleItemAccordion />
          </Peer>
          <Peer
            {...markGap}
            name="SideNavigation icon to Machines"
            target=".side-navigation-item > .row"
            gridReference=".side-navigation-label"
          >
            <DesktopFrame title="SideNavigation" className={tier} rail>
              <MAASNavigation />
            </DesktopFrame>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
