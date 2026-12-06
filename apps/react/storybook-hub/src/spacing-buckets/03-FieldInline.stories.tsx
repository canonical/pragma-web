import { Chip, InlineCode, KeyboardKey } from "@canonical/react-ds-global";
import {
  ComboboxInput,
  NumberInput,
  PasswordInput,
  SelectInput,
  TextareaInput,
  TextInput,
} from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/03 Field inline",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const releases = [
  { value: "jammy", label: "22.04" },
  { value: "noble", label: "24.04" },
];

export const FieldInline: Story = {
  name: "03 Field inline",
  render: () => (
    <BucketPage
      rule="Fields, Chips, inline code and keys use the field inset."
      why="Compare where entered text and inline data start. The Select, Password and Combobox reserve room for their trailing controls."
    >
      {(tier) => (
        <>
          <h3 className="h5">
            <code>spacing.inset.input.inline</code> ·{" "}
            {tier === "site" ? 16 : 12}px
          </h3>
          <Row layout="stack" useBodyBaseline>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Text input"
              target="input"
            >
              <div className="bucket-control-field">
                <TextInput aria-label="Name" defaultValue="Ada Lovelace" />
              </div>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Select"
              target="select"
            >
              <div className="bucket-control-field">
                <SelectInput aria-label="Release" options={releases} />
              </div>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Number input"
              target="input"
            >
              <div className="bucket-control-field">
                <NumberInput aria-label="Count" defaultValue={3} />
              </div>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Password input"
              target="input"
            >
              <div className="bucket-control-field">
                <PasswordInput aria-label="Password" defaultValue="secret" />
              </div>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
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
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Textarea"
              target="textarea"
            >
              <div className="bucket-control-field">
                <TextareaInput
                  aria-label="Notes"
                  rows={2}
                  defaultValue={"Ubuntu\nSummit"}
                />
              </div>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Inline code"
              target="code"
            >
              <p>
                <InlineCode>apt install</InlineCode>
              </p>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Keyboard key"
              target=".keyboard-key, kbd"
            >
              <p>
                <KeyboardKey keyValue="a" />
              </p>
            </Peer>
            <Peer
              aside
              axis="inline"
              measure="inline"
              name="Chip"
              target=".chip > .pill"
            >
              <Chip value="24.04" />
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
