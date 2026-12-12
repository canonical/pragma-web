import { KeyboardKey } from "@canonical/react-ds-global";
import {
  ComboboxInput,
  DateInput,
  DateTimeInput,
  NumberInput,
  PasswordInput,
  SelectInput,
  TextareaInput,
  TextInput,
  TimeInput,
} from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { BucketPage, bucketStory, inlineInset, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-03-field-inline",
  title: "Spacing buckets/Insets/Field inline",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const releases = [
  { value: "jammy", label: "22.04" },
  { value: "noble", label: "24.04" },
];

type FieldPeerProps = { name: string; children: ReactNode; target?: string };

function FieldPeer({ name, children, target = "input" }: FieldPeerProps) {
  return (
    <Peer {...inlineInset} name={name} target={target}>
      <div className="bucket-control-field">{children}</div>
    </Peer>
  );
}

export const FieldInline: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="Fields and keyboard keys use the field inset."
      why="Compare the text inset with the square at the trailing edge of a control. Native date and time indicators follow the browser."
    >
      {(tier) => (
        <>
          <h3 className="h5">
            Field inset · <code>spacing.inset.input.inline</code> ·{" "}
            {tier === "site" ? 16 : 12}px
          </h3>
          <Row layout="stack" useBodyBaseline>
            <FieldPeer name="Text input">
              <TextInput aria-label="Name" defaultValue="Ada Lovelace" />
            </FieldPeer>
            <FieldPeer name="Select" target="select">
              <SelectInput aria-label="Release" options={releases} />
            </FieldPeer>
            <FieldPeer name="Number input">
              <NumberInput aria-label="Count" defaultValue={3} />
            </FieldPeer>
            <FieldPeer name="Password input">
              <PasswordInput aria-label="Password" defaultValue="secret" />
            </FieldPeer>
            <FieldPeer name="Combobox input" target='input[role="combobox"]'>
              <ComboboxInput
                aria-label="Release codename"
                options={releases}
                value="noble"
              />
            </FieldPeer>
            <FieldPeer name="Date">
              <DateInput aria-label="Start date" defaultValue="2026-12-11" />
            </FieldPeer>
            <FieldPeer name="Time">
              <TimeInput aria-label="Start time" defaultValue="09:30" />
            </FieldPeer>
            <FieldPeer name="Date and time">
              <DateTimeInput
                aria-label="Meeting"
                defaultValue="2026-12-11T09:30"
              />
            </FieldPeer>
            <FieldPeer name="Textarea" target="textarea">
              <TextareaInput
                aria-label="Notes"
                rows={2}
                defaultValue={"Ubuntu\nSummit"}
              />
            </FieldPeer>
            <Peer
              {...inlineInset}
              name="Keyboard key"
              target=".keyboard-key, kbd"
            >
              <p>
                <KeyboardKey keyValue="a" />
              </p>
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
