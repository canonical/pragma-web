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
            <Peer {...inlineInset} name="Text input" target="input">
              <div className="bucket-control-field">
                <TextInput aria-label="Name" defaultValue="Ada Lovelace" />
              </div>
            </Peer>
            <Peer {...inlineInset} name="Select" target="select">
              <div className="bucket-control-field">
                <SelectInput aria-label="Release" options={releases} />
              </div>
            </Peer>
            <Peer {...inlineInset} name="Number input" target="input">
              <div className="bucket-control-field">
                <NumberInput aria-label="Count" defaultValue={3} />
              </div>
            </Peer>
            <Peer {...inlineInset} name="Password input" target="input">
              <div className="bucket-control-field">
                <PasswordInput aria-label="Password" defaultValue="secret" />
              </div>
            </Peer>
            <Peer
              {...inlineInset}
              name="Combobox input"
              target='input[role="combobox"]'
            >
              <div className="bucket-control-field">
                <ComboboxInput
                  aria-label="Release codename"
                  options={releases}
                  value="noble"
                />
              </div>
            </Peer>
            <Peer {...inlineInset} name="Date" target="input">
              <div className="bucket-control-field">
                <DateInput aria-label="Start date" defaultValue="2026-12-11" />
              </div>
            </Peer>
            <Peer {...inlineInset} name="Time" target="input">
              <div className="bucket-control-field">
                <TimeInput aria-label="Start time" defaultValue="09:30" />
              </div>
            </Peer>
            <Peer {...inlineInset} name="Date and time" target="input">
              <div className="bucket-control-field">
                <DateTimeInput
                  aria-label="Meeting"
                  defaultValue="2026-12-11T09:30"
                />
              </div>
            </Peer>
            <Peer {...inlineInset} name="Textarea" target="textarea">
              <div className="bucket-control-field">
                <TextareaInput
                  aria-label="Notes"
                  rows={2}
                  defaultValue={"Ubuntu\nSummit"}
                />
              </div>
            </Peer>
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
