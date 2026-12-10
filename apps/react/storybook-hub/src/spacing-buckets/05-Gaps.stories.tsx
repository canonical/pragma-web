import { Button } from "@canonical/react-ds-global";
import { Field, Form, TextInput } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useId } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-05-gaps",
  title: "Spacing buckets/Gaps/Container gaps",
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

function GapExample({
  title,
  token,
  why,
  children,
}: {
  readonly title: string;
  readonly token?: string;
  readonly why: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="bucket-gap-example">
      <div>
        <h4 className="h5">{title}</h4>
        {token && <code>{token}</code>}
        <Row layout="stack">{children}</Row>
      </div>
      <p>{why}</p>
    </div>
  );
}

export const Gaps: Story = {
  name: "Examples",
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
            Mark to label
          </a>{" "}
          for the separate 8px gap from a mark to its label.
        </>
      }
    >
      {(tier) => (
        <>
          <h3 className="h5">Inline gaps</h3>
          <GapExample
            title="Item inline · 8px"
            token="spacing.gap.item.inline"
            why="The action group separates peer actions."
          >
            <Peer measure="gaps" axis="inline">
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
          </GapExample>
          <h3 className="h5">Block gaps</h3>
          <GapExample
            title="Abut · 0px between body lines"
            why={`The lines share one text box. Their baselines are ${tier === "site" ? 24 : 20}px apart.`}
          >
            <Peer measure="lines" target="p">
              <LabelAndHelp />
            </Peer>
          </GapExample>
          <GapExample
            title="Abut · 0px between field parts"
            why={`The field adds no gap between its label, control and help. The separate label and help baselines are ${tier === "site" ? 40 : 32}px apart.`}
          >
            <Peer measure="gaps" axis="block" target=".field, .field .payload">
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
          </GapExample>
          <GapExample
            title={`Item block · ${tier === "site" ? 8 : 4}px`}
            token="spacing.gap.item.block"
            why="The stack separates related items."
          >
            <Peer measure="gaps" axis="block">
              <div
                style={{ display: "grid", gap: "var(--ds-spacing-item-block)" }}
              >
                <p>Changes saved.</p>
                <p>Notifications are on.</p>
              </div>
            </Peer>
          </GapExample>
          <GapExample
            title={`Group block · ${tier === "site" ? 24 : 20}px`}
            token="spacing.gap.group.block"
            why="The form separates complete fields. Parts within each field still abut."
          >
            <Peer measure="gaps" axis="block" target="form, .field">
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
          </GapExample>
          <GapExample
            title={`Section block · ${tier === "site" ? 72 : 40}px`}
            token="spacing.gap.section.block"
            why="The page separates complete sections."
          >
            <Peer measure="gaps" axis="block">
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
          </GapExample>
        </>
      )}
    </BucketPage>
  ),
};
