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
import { BucketPage, bucketStory, inlineInset, Peer, Row } from "./measure.js";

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
      rule="Fields and keyboard keys use the field inset. The inline text inset matches one Ubuntu Sans space at the prose size for InlineCode and the label size for regular Chips."
      why="Compare where entered text and inline data start. The Select, Password and Combobox reserve room for their trailing controls."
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
            <Peer {...inlineInset} name="Textarea" target="textarea">
              <div className="bucket-control-field">
                <TextareaInput
                  aria-label="Notes"
                  rows={2}
                  defaultValue={"Ubuntu\nSummit"}
                />
              </div>
            </Peer>
            <Peer {...inlineInset} name="Inline code" target="code">
              <p>
                <InlineCode>apt install</InlineCode>
              </p>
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
            <Peer {...inlineInset} name="Chip" target=".chip > .pill">
              <Chip value="24.04" />
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
