import { QueryInput } from "@canonical/dataviews-react";
import { Button as AnboxButton } from "@canonical/react-ds-app-anbox";
import { Button as LandscapeButton } from "@canonical/react-ds-app-landscape";
import { Button as LxdButton } from "@canonical/react-ds-app-lxd";
import { Button as PortalButton } from "@canonical/react-ds-app-portal";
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
import { type ReactNode, useState } from "react";
import { BucketPage, bucketStory, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/01 Control block",
  ...bucketStory,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const options = [
  { value: "jammy", label: "22.04" },
  { value: "noble", label: "24.04" },
];
const noop = (): void => undefined;

type Sample = {
  readonly name: string;
  readonly fixture: ReactNode;
  readonly target?: string;
  readonly field?: boolean;
  readonly width?: string;
};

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

const actions: readonly Sample[] = [
  { name: "Button", fixture: <Button>Save</Button> },
  { name: "Leading icon", fixture: <Button icon="edit">Edit</Button> },
  { name: "Static Chip", fixture: <Chip value="24.04" /> },
  { name: "Clickable Chip", fixture: <Chip value="Noble" onClick={noop} /> },
  { name: "Dismissible Chip", fixture: <Chip value="LTS" onDismiss={noop} /> },
  {
    name: "Standalone Badge",
    fixture: <Badge value={12} placement="standalone" />,
    target: ".badge-label",
  },
];

const fields: readonly Sample[] = [
  {
    name: "Text input",
    fixture: <TextInput aria-label="Project" defaultValue="Ubuntu" />,
    target: ".text.chrome, input",
  },
  {
    name: "Select",
    fixture: <SelectInput aria-label="Release" options={options} />,
    target: ".select.chrome, select",
  },
  {
    name: "Password",
    fixture: <PasswordInput aria-label="Password" defaultValue="secret" />,
    target: ".password.chrome, input",
  },
  {
    name: "Number",
    fixture: <NumberInput aria-label="Count" defaultValue={3} />,
    target: ".number.chrome, input",
  },
  {
    name: "Phone",
    fixture: <PhoneInput value="+442079460000" defaultCountry="GB" />,
    target: ".phone.chrome, .number-input",
  },
  {
    name: "Date",
    fixture: <DateInput aria-label="Date" defaultValue="2026-12-05" />,
    target: "input",
  },
  {
    name: "Time",
    fixture: <TimeInput aria-label="Time" defaultValue="12:00" />,
    target: "input",
  },
  {
    name: "Date and time",
    fixture: (
      <DateTimeInput
        aria-label="Date and time"
        defaultValue="2026-12-05T12:00"
      />
    ),
    target: "input",
  },
  {
    name: "Combobox",
    fixture: (
      <ComboboxInput
        aria-label="Release codename"
        options={options}
        value="noble"
      />
    ),
    target: '.combobox-input.chrome, input[role="combobox"]',
  },
  {
    name: "Color picker",
    fixture: (
      <ColorInput
        className="bucket-color-sample"
        value="#E95420"
        swatches={["#E95420", "#77216F"]}
      />
    ),
    target: ".color-trigger",
  },
  {
    name: "Inline color input",
    fixture: <ColorInput value="#E95420" swatches={[]} />,
    target: ".hex-input-row.chrome, input",
  },
  {
    name: "QueryInput field and clear control",
    fixture: <QueryField />,
    target: ".query-input .field, input, .clear",
    width: "20rem",
  },
];

const composite: readonly Sample[] = [
  {
    name: "Tabs · closes at the strip",
    fixture: (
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
    ),
    target: "nav.tabs, .tabs-link",
  },
  {
    name: "Accordion disclosure",
    fixture: (
      <Accordion>
        <Accordion.Item heading="Release notes">
          <p>Details</p>
        </Accordion.Item>
      </Accordion>
    ),
    target: "summary",
  },
  {
    name: "Field label and input · abut",
    fixture: (
      <Form onSubmit={noop} defaultValues={{ name: "Ubuntu" }}>
        <Field name="name" inputType="text" label="Project name" />
      </Form>
    ),
    target: ".field label, .field input",
    field: true,
  },
  {
    name: "Range slider and number",
    fixture: (
      <Form onSubmit={noop} defaultValues={{ count: 20 }}>
        <Field
          name="count"
          inputType="range"
          label="Volume"
          min={0}
          max={100}
        />
      </Form>
    ),
    target: ".field label, .range-control, .range-number input",
    field: true,
  },
  ...(["checkbox", "switch"] as const).map((inputType) => ({
    name: inputType === "checkbox" ? "Checkbox label" : "Switch label",
    fixture: (
      <Form onSubmit={noop} defaultValues={{ selected: true }}>
        {inputType === "checkbox" ? (
          <Field name="selected" inputType="checkbox" label="Subscribe" />
        ) : (
          <Field name="selected" inputType="switch" label="Live updates" />
        )}
      </Form>
    ),
    target: ".field label",
  })),
];

const productButtons: readonly Sample[] = [
  { name: "Anbox Button", fixture: <AnboxButton>Save</AnboxButton> },
  {
    name: "Landscape Button",
    fixture: <LandscapeButton>Save</LandscapeButton>,
  },
  { name: "LXD Button", fixture: <LxdButton>Save</LxdButton> },
  { name: "Portal Button", fixture: <PortalButton>Save</PortalButton> },
];

function Comparison({
  samples,
  fields = false,
}: {
  readonly samples: readonly Sample[];
  readonly fields?: boolean;
}) {
  return (
    <Row layout="control">
      {samples.map(({ name, fixture, target, field, width }) => (
        <Peer key={name} name={name} {...(target ? { target } : {})}>
          {fields || field ? (
            <div className="bucket-control-field" style={{ inlineSize: width }}>
              {fixture}
            </div>
          ) : (
            fixture
          )}
        </Peer>
      ))}
    </Row>
  );
}

export const ControlBlock: Story = {
  name: "01 Control block",
  render: () => (
    <BucketPage
      rule="Standalone controls use symmetric block padding and close on the baseline grid."
      why="Compare body text with these inspection samples on each row. They show the controls’ current spacing. Pink ticks mark text baselines or native controls’ CSS alignment baselines. Blue shows padding and orange shows trailing space."
    >
      {(tier) => (
        <>
          <h3 className="h5">Actions and indicators</h3>
          <Comparison samples={actions} />
          <h3 className="h5">Single-line inputs</h3>
          <Comparison samples={fields} fields />
          <h3 className="h5">Composite controls</h3>
          <Comparison samples={composite} />
          {tier === "app" && (
            <>
              <h3 className="h5">Product Buttons</h3>
              <p>
                These specimens show an open styling interaction in the combined
                Storybook. Shared styles give their text Buttons a square box
                here.
              </p>
              <Comparison samples={productButtons} />
            </>
          )}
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
