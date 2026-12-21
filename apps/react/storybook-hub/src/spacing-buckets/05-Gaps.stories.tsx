import { Button, Card, Section } from "@canonical/react-ds-global";
import { Field, Form } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-02-gaps-02-02-container-gaps",
  title: "Spacing buckets/02 Gaps/02.02 Container gaps",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const submit = (): void => undefined;
const blockGaps = { measure: "gaps", axis: "block" } as const;

function GapExample({
  title,
  token,
  children,
}: {
  readonly title: string;
  readonly token?: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="bucket-gap-example">
      <div>
        <h4 className="h5">{title}</h4>
        {token && <code>{token}</code>}
        <Row layout="stack">{children}</Row>
      </div>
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
          See{" "}
          <a
            href="./?path=/story/spacing-buckets-02-gaps-02-01-mark-to-label--marks"
            target="_top"
          >
            Mark to label
          </a>{" "}
          for the mark gap.
        </>
      }
    >
      {(tier) => (
        <>
          <h3 className="h5">Inline gaps</h3>
          <GapExample title="Item inline · 8px" token="spacing.gap.item.inline">
            <Peer measure="gaps" axis="inline" target=".card-footer">
              <div className="grid">
                <Card>
                  <Card.Footer>
                    <Button importance="secondary">Cancel</Button>
                    <Button>Save</Button>
                  </Card.Footer>
                </Card>
              </div>
            </Peer>
          </GapExample>
          <h3 className="h5">Block gaps</h3>
          <GapExample title="Abut · 0px between body lines">
            <Peer measure="lines" target="p" controlField>
              <p>
                Project name
                <br />
                Shown on your profile.
              </p>
            </Peer>
          </GapExample>
          <GapExample title="Abut · 0px between field parts">
            <Peer {...blockGaps} target=".field, .field .payload" controlField>
              <Form onSubmit={submit} defaultValues={{ name: "Atlas" }}>
                <Field
                  name="name"
                  inputType="text"
                  label="Project name"
                  description="Shown on your profile."
                />
              </Form>
            </Peer>
          </GapExample>
          <GapExample
            title={`Item block · ${tier === "site" ? 8 : 4}px`}
            token="spacing.gap.item.block"
          >
            <Peer {...blockGaps} target=".card-content">
              <div className="grid">
                <Card>
                  <Card.Content>
                    <p className="p">Changes saved.</p>
                    <p className="p">Notifications are on.</p>
                  </Card.Content>
                </Card>
              </div>
            </Peer>
          </GapExample>
          <GapExample
            title={`Group block · ${tier === "site" ? 24 : 20}px`}
            token="spacing.gap.group.block"
          >
            <Peer {...blockGaps} target="form, .field" controlField>
              <Form
                onSubmit={submit}
                defaultValues={{ first: "Ada", last: "Lovelace" }}
              >
                <Field name="first" inputType="text" label="First name" />
                <Field name="last" inputType="text" label="Last name" />
              </Form>
            </Peer>
          </GapExample>
          <GapExample
            title={`Section block · ${tier === "site" ? 72 : 40}px`}
            token="spacing.gap.section.block"
          >
            <Peer target=".section">
              <div>
                <Section>
                  <p className="p">Workspace settings</p>
                </Section>
                <p className="p">Project access</p>
              </div>
            </Peer>
          </GapExample>
        </>
      )}
    </BucketPage>
  ),
};
