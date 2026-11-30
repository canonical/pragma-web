import { Button, Card } from "@canonical/react-ds-global";
import { Field, Form } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/05 Gaps",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const submit = (): void => undefined;

/**
 * Real compositions, each measured where its container owns the gap. A
 * stacked field's label, control and help abut; the item gap separates the
 * pieces of one unit, such as a Card footer's actions; the group gap separates
 * complete fields. The Card owns its frame and section insets (06 Surfaces).
 */
export const Gaps: Story = {
  name: "05 Gaps",
  render: () => (
    <BucketPage
      rule="A container owns the gaps between its children: a stacked label and what it labels abut, a label beside its control takes the inline item gap, item gaps separate the pieces of one unit, group gaps separate complete units, and page section gaps stay with the page."
      why="Each gap says how closely two things belong together, so the same relationship always gets the same gap. Item gaps are 8px inline and 8/4/4px block, group gaps 24/20/20px and section gaps 72/40/40px (Sites/Documentation/Applications)."
    >
      {() => (
        <Row>
          <Peer
            name="Field: label, control, help (abut)"
            measure="gaps"
            target=".field"
          >
            <Form onSubmit={submit} defaultValues={{ name: "" }}>
              <Field
                name="name"
                inputType="text"
                label="Name"
                description="Shown on your profile."
              />
            </Form>
          </Peer>
          <Peer name="Form: two fields (group)" measure="gaps" target="form">
            <Form onSubmit={submit} defaultValues={{ first: "", last: "" }}>
              <Field name="first" inputType="text" label="First name" />
              <Field name="last" inputType="text" label="Last name" />
            </Form>
          </Peer>
          <Peer
            name="Card footer actions (item)"
            measure="gaps"
            target=".card-footer, .footer"
          >
            <div className="grid" style={{ gridTemplateColumns: "20rem" }}>
              <Card>
                <Card.Header>
                  <h4>Ubuntu 24.04 LTS</h4>
                </Card.Header>
                <Card.Content>
                  <p className="p">Ten years of security maintenance.</p>
                </Card.Content>
                <Card.Footer>
                  <Button>Download</Button>
                  <Button>Release notes</Button>
                </Card.Footer>
              </Card>
            </div>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
