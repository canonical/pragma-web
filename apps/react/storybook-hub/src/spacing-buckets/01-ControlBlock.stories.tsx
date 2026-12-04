import { Button, Chip, Tabs } from "@canonical/react-ds-global";
import {
  NumberInput,
  PasswordInput,
  SelectInput,
  TextInput,
} from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/01 Control block",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const options = [
  { value: "jammy", label: "22.04" },
  { value: "noble", label: "24.04" },
];

/**
 * Body text, then every standalone text-bearing control of the tier.
 * The guides run from the text reference: each control starts its text on the
 * same baseline and closes on the same occupied end, because each pads its
 * body line by the control block inset plus its own nudge. Baseline ticks mark
 * text the page can measure; a native field's value is not, so fields show
 * their insets only. The tab strip closes on the grid once, at the strip.
 * Icon-only Buttons are square and make no baseline claim, so they sit in
 * their own row.
 */
export const ControlBlock: Story = {
  name: "01 Control block",
  render: () => (
    <BucketPage
      rule="Standalone controls close on the baseline grid. Ordinary controls use equal block padding. A Chip supplies its baseline correction at block start and closes at block end."
      why="Body text, actions, fields and tabs share one control height, so a row of any of them closes on one line and shares one baseline. Sites have no control block inset (40px controls); Documentation and Applications add 4px (32px controls). A Chip keeps the tier body line height and uses its own block-start padding to align its text to the same baseline."
    >
      {() => (
        <>
          <Row>
            <Peer name="Body text">
              <p>Body text</p>
            </Peer>
            <Peer name="Button">
              <Button>Save</Button>
            </Peer>
            <Peer name="Button, leading icon">
              <Button icon="edit">Edit</Button>
            </Peer>
            <Peer name="Chip (always dense)">
              <Chip value="24.04" />
            </Peer>
            <Peer name="TextInput">
              <TextInput aria-label="Text" defaultValue="Text" />
            </Peer>
            <Peer name="SelectInput">
              <SelectInput aria-label="Release" options={options} />
            </Peer>
            <Peer name="PasswordInput">
              <PasswordInput aria-label="Password" defaultValue="secret" />
            </Peer>
            <Peer name="NumberInput">
              <NumberInput aria-label="Count" defaultValue={3} />
            </Peer>
            <Peer name="Tabs (strip closes once)" target="nav.tabs, .tabs-link">
              <Tabs
                aria-label="Sections"
                currentUrl="#/overview"
                navigationRoot={{
                  key: "root",
                  items: [
                    { url: "#/overview", label: "Overview" },
                    { url: "#/specifications", label: "Specifications" },
                  ],
                }}
              />
            </Peer>
          </Row>
          <Row>
            <Peer name="Button">
              <Button>Save</Button>
            </Peer>
            <Peer name="Icon-only Button (square)">
              <Button icon="edit" aria-label="Edit" />
            </Peer>
          </Row>
        </>
      )}
    </BucketPage>
  ),
};
