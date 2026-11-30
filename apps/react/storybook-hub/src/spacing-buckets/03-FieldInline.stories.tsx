import { Button, InlineCode, KeyboardKey } from "@canonical/react-ds-global";
import {
  SelectInput,
  TextareaInput,
  TextInput,
} from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/03 Field inline",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Entered data and input-like text, then a Button as the breaker. The blue
 * bands are the inline insets: every field-like owner takes the 8px field
 * inset in every tier, while the Button keeps its wider action inset. A
 * select's chevron room is its own, not part of the text inset.
 */
export const FieldInline: Story = {
  name: "03 Field inline",
  render: () => (
    <BucketPage
      rule="Entered data and input-like rows use the field inset on their inline edges; the role stays separate from action insets and mark gaps."
      why="Text you type or read as data sits the same distance from its box edge, so fields, code and keys line their text up. It is 8px in every tier."
    >
      {() => (
        <Row>
          <Peer measure="inline" name="TextInput">
            <TextInput aria-label="Name" defaultValue="Ada Lovelace" />
          </Peer>
          <Peer measure="inline" name="SelectInput">
            <SelectInput
              aria-label="Release"
              options={[
                { value: "jammy", label: "22.04" },
                { value: "noble", label: "24.04" },
              ]}
            />
          </Peer>
          <Peer measure="inline" name="TextareaInput">
            <TextareaInput aria-label="Notes" rows={2} defaultValue="Notes" />
          </Peer>
          <Peer measure="inline" name="InlineCode" target="code">
            <p>
              <InlineCode>apt install</InlineCode>
            </p>
          </Peer>
          <Peer measure="inline" name="KeyboardKey" target=".keyboard-key, kbd">
            <p>
              <KeyboardKey keyValue="a" />
            </p>
          </Peer>
          <Peer measure="inline" name="Button (action inset)">
            <Button>Save</Button>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
