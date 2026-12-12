import { QueryInput } from "@canonical/dataviews-react";
import {
  Accordion,
  Badge,
  Button,
  Chip,
  Tabs,
} from "@canonical/react-ds-global";
import {
  ColorInput,
  ComboboxInput,
  DateInput,
  DateTimeInput,
  Field,
  Form,
  NumberInput,
  PasswordInput,
  PhoneInput,
  SelectInput,
  TextInput,
  TimeInput,
} from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  id: "spacing-buckets-01-control-block",
  title: "Spacing buckets/Insets/Control block",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const options = [
  { value: "jammy", label: "22.04" },
  { value: "noble", label: "24.04" },
];
const noop = (): void => undefined;

function QueryField() {
  const [value, setValue] = useState("Ubuntu");
  return (
    <QueryInput
      label="Search releases"
      value={value}
      onValueChange={setValue}
      clearLabel="Clear search"
      onClear={() => setValue("")}
      style={{ minInlineSize: "min(20rem, 100%)" }}
    />
  );
}

export const ControlBlock: Story = {
  name: "Examples",
  render: () => (
    <BucketPage
      rule="Standalone controls use symmetric block padding and close on the baseline grid."
      why="Compare body text with these inspection samples on each row. They show the controls’ current spacing. Pink ticks mark text baselines or native controls’ CSS alignment baselines. Blue shows padding and orange shows trailing space."
    >
      {() => (
        <>
          <h3 className="h5">Actions and indicators</h3>
          <Row layout="control">
            <Peer name="Button">
              <Button>Save</Button>
            </Peer>
            <Peer name="Leading icon">
              <Button icon="edit">Edit</Button>
            </Peer>
            <Peer name="Static Chip">
              <Chip value="24.04" />
            </Peer>
            <Peer name="Clickable Chip">
              <Chip value="Noble" onClick={noop} />
            </Peer>
            <Peer name="Dismissible Chip">
              <Chip value="LTS" onDismiss={noop} />
            </Peer>
            <Peer name="Standalone Badge" target=".badge-label">
              <Badge value={12} className="spacing-text-seat" />
            </Peer>
          </Row>
          <h3 className="h5">Single-line inputs</h3>
          <Row layout="control">
            <Peer controlField name="Text input" target=".text.chrome, input">
              <TextInput aria-label="Project" defaultValue="Ubuntu" />
            </Peer>
            <Peer controlField name="Select" target=".select.chrome, select">
              <SelectInput aria-label="Release" options={options} />
            </Peer>
            <Peer controlField name="Password" target=".password.chrome, input">
              <PasswordInput aria-label="Password" defaultValue="secret" />
            </Peer>
            <Peer controlField name="Number" target=".number.chrome, input">
              <NumberInput aria-label="Count" defaultValue={3} />
            </Peer>
            <Peer
              controlField
              name="Phone"
              target=".phone.chrome, .number-input"
            >
              <PhoneInput value="+442079460000" defaultCountry="GB" />
            </Peer>
            <Peer controlField name="Date" target="input">
              <DateInput aria-label="Date" defaultValue="2026-12-05" />
            </Peer>
            <Peer controlField name="Time" target="input">
              <TimeInput aria-label="Time" defaultValue="12:00" />
            </Peer>
            <Peer controlField name="Date and time" target="input">
              <DateTimeInput
                aria-label="Date and time"
                defaultValue="2026-12-05T12:00"
              />
            </Peer>
            <Peer
              controlField
              name="Combobox"
              target='.combobox-input.chrome, input[role="combobox"]'
            >
              <ComboboxInput
                aria-label="Release codename"
                options={options}
                value="noble"
              />
            </Peer>
            <Peer controlField name="Color picker" target=".color-trigger">
              <ColorInput
                className="bucket-color-sample"
                value="#E95420"
                swatches={["#E95420", "#77216F"]}
              />
            </Peer>
            <Peer
              controlField
              name="Inline color input"
              target=".hex-input-row.chrome, input"
            >
              <ColorInput value="#E95420" swatches={[]} />
            </Peer>
            <Peer
              name="QueryInput field and clear control"
              target=".query-input .field, input, .clear"
              controlField="20rem"
            >
              <QueryField />
            </Peer>
          </Row>
          <h3 className="h5">Composite controls</h3>
          <Row layout="control">
            <Peer
              name="Tabs · closes at the strip"
              target="nav.tabs, .tabs-link"
            >
              <Tabs
                aria-label="Sections"
                currentUrl="#/overview"
                navigationRoot={{
                  key: "root",
                  items: [
                    { url: "#/overview", label: "Overview" },
                    { key: "details", label: "Details" },
                  ],
                }}
              />
            </Peer>
            <Peer name="Accordion disclosure" target="summary">
              <Accordion>
                <Accordion.Item heading="Release notes">
                  <p>Details</p>
                </Accordion.Item>
              </Accordion>
            </Peer>
            <Peer
              controlField
              name="Field label and input · abut"
              target=".field label, .field input"
            >
              <Form onSubmit={noop} defaultValues={{ name: "Ubuntu" }}>
                <Field name="name" inputType="text" label="Project name" />
              </Form>
            </Peer>
            <Peer
              controlField
              name="Range slider and number"
              target=".field label, .range-control, .range-number input"
            >
              <Form onSubmit={noop} defaultValues={{ count: 20 }}>
                <Field
                  name="count"
                  inputType="range"
                  label="Volume"
                  min={0}
                  max={100}
                />
              </Form>
            </Peer>
            <Peer name="Checkbox label" target=".field label">
              <Form onSubmit={noop} defaultValues={{ selected: true }}>
                <Field name="selected" inputType="checkbox" label="Subscribe" />
              </Form>
            </Peer>
            <Peer name="Switch label" target=".field label">
              <Form onSubmit={noop} defaultValues={{ selected: true }}>
                <Field
                  name="selected"
                  inputType="switch"
                  label="Live updates"
                />
              </Form>
            </Peer>
          </Row>
          <h3 className="h5">Square icon action</h3>
          <Row>
            <Peer name="Button">
              <Button>Save</Button>
            </Peer>
            <Peer name="Icon-only Button">
              <Button icon="edit" aria-label="Edit" />
            </Peer>
          </Row>
          <details>
            <summary>Control block comparisons still to add</summary>
            <p>
              ContextualMenu and DropdownButton rows, QueryInput suggestions,
              DataViews Search and filters, AddFilterWalk, sheet options,
              IconButtonStandIn, focused SkipLink, TokenTable search and legacy
              input chrome.
            </p>
          </details>
        </>
      )}
    </BucketPage>
  ),
};
