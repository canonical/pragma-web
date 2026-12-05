import { Button } from "@canonical/react-ds-global";
import { Field, Form, TextInput } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/05 Gaps",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const submit = (): void => undefined;

function LabelAndHelp() {
  const field = useId();
  const help = useId();
  return (
    <div className="bucket-control-field">
      <p>
        <label htmlFor={field}>Project name</label>
        <br />
        <span id={help}>Shown on your profile.</span>
      </p>
      <TextInput id={field} aria-describedby={help} defaultValue="Atlas" />
    </div>
  );
}

export const Gaps: Story = {
  name: "05 Gaps",
  render: () => (
    <BucketPage
      rule="A container owns the gaps between its children."
      why={
        <>
          Orange shows space between boxes. A pink seam shows where boxes meet.
          See{" "}
          <a
            href="./?path=/story/spacing-buckets-04-marks--marks"
            target="_top"
          >
            04 Marks
          </a>{" "}
          for the separate 8px gap from a mark to its label.
        </>
      }
    >
      {(tier) => (
        <>
          <h3 className="h5">Horizontal gaps</h3>
          <Row layout="stack">
            <Peer
              name="Item inline · 8px between actions"
              measure="gaps"
              axis="inline"
            >
              <div
                style={{
                  display: "flex",
                  gap: "var(--ds-spacing-item-inline)",
                }}
              >
                <Button importance="secondary">Cancel</Button>
                <Button>Save</Button>
              </div>
            </Peer>
          </Row>
          <h3 className="h5">Vertical gaps</h3>
          <Row layout="stack">
            <Peer
              name={`Abut · relationship example with 0px between adjacent body lines and ${tier === "site" ? 24 : 20}px between baselines`}
              measure="lines"
              target="p"
            >
              <LabelAndHelp />
            </Peer>
            <Peer
              name={`Abut · Pragma Field adds 0px container gap. The label and help use separate text boxes with baselines ${tier === "site" ? 40 : 32}px apart.`}
              measure="gaps"
              axis="block"
              target=".field, .field .payload"
            >
              <div className="bucket-control-field">
                <Form onSubmit={submit} defaultValues={{ name: "Atlas" }}>
                  <Field
                    name="name"
                    inputType="text"
                    label="Project name"
                    description="Shown on your profile."
                  />
                </Form>
              </div>
            </Peer>
            <Peer
              name={`Item block · ${tier === "site" ? 8 : 4}px between related items`}
              measure="gaps"
              axis="block"
            >
              <div
                style={{ display: "grid", gap: "var(--ds-spacing-item-block)" }}
              >
                <p>Changes saved.</p>
                <p>Notifications are on.</p>
              </div>
            </Peer>
            <Peer
              name={`Group · ${tier === "site" ? 24 : 20}px between complete fields, 0px label to input`}
              measure="gaps"
              axis="block"
              target="form, .field"
            >
              <div className="bucket-control-field">
                <Form
                  onSubmit={submit}
                  defaultValues={{ first: "Ada", last: "Lovelace" }}
                >
                  <Field name="first" inputType="text" label="First name" />
                  <Field name="last" inputType="text" label="Last name" />
                </Form>
              </div>
            </Peer>
            <Peer
              name={`Page section · ${tier === "site" ? 72 : 40}px between complete sections`}
              measure="gaps"
              axis="block"
            >
              <div
                style={{ display: "grid", gap: "var(--ds-spacing-section)" }}
              >
                <section>
                  <p>Workspace settings</p>
                </section>
                <section>
                  <p>Project access</p>
                </section>
              </div>
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
