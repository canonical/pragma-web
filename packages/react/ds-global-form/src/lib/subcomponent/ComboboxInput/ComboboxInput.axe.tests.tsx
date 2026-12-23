import { fireEvent, render, screen } from "@testing-library/react";
import type React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, it } from "vitest";
import expectNoAxeViolations from "../../../testing/expectNoAxeViolations.js";
import { ComboboxField } from "../../component/ComboboxField/index.js";
import type { ComboboxItem } from "../ComboboxPopover/index.js";
import { ComboboxInput } from "./ComboboxInput.js";

const fruits: ComboboxItem[] = [
  { value: "apple", label: "Apple", count: 5 },
  { value: "banana", label: "Banana", count: 12 },
  { value: "cherry", label: "Cherry", count: 8 },
];

const groupedFruits: ComboboxItem[] = [
  {
    id: "orchard",
    label: "Orchard",
    options: [
      { value: "apple", label: "Apple", count: 5 },
      { value: "pear", label: "Pear", count: 3 },
    ],
  },
  { value: "banana", label: "Banana", count: 12 },
];

function FieldForm({
  value,
  error,
  ...props
}: React.ComponentProps<typeof ComboboxField> & {
  value?: string | string[];
  error?: string;
}) {
  const methods = useForm({
    defaultValues: { [props.name]: value },
    errors: error
      ? { [props.name]: { type: "manual", message: error } }
      : undefined,
  });
  return (
    <FormProvider {...methods}>
      <form>
        <ComboboxField {...props} />
      </form>
    </FormProvider>
  );
}

const openWithHighlight = () => {
  const input = screen.getByRole("combobox");
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "ArrowDown" });
};

const openWithoutMatch = () => {
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "zzz" } });
};

const states: {
  name: string;
  element: React.ReactElement;
  drive?: () => void;
}[] = [
  {
    name: "a single combobox named by aria-label",
    element: <ComboboxInput aria-label="Fruit" options={fruits} />,
  },
  {
    name: "a multiple combobox named by aria-label",
    element: (
      <ComboboxInput aria-label="Fruits" multiple options={fruits} value={[]} />
    ),
  },
  {
    name: "a single field with a value",
    element: (
      <FieldForm name="fruit" label="Fruit" options={fruits} value="apple" />
    ),
  },
  {
    name: "a multiple field with chips and badge",
    element: (
      <FieldForm
        name="fruits"
        label="Fruits"
        multiple
        showFooter
        options={fruits}
        value={["apple", "banana"]}
      />
    ),
  },
  {
    name: "a single field with its list open on a highlight",
    element: (
      <FieldForm name="fruit" label="Fruit" options={fruits} value="apple" />
    ),
    drive: openWithHighlight,
  },
  {
    name: "a multiple field with its list open on a highlight",
    element: (
      <FieldForm
        name="fruits"
        label="Fruits"
        multiple
        showFooter
        options={fruits}
        value={["apple"]}
      />
    ),
    drive: openWithHighlight,
  },
  {
    name: "a grouped multiple field with its popover open",
    element: (
      <FieldForm
        name="produce"
        label="Produce"
        multiple
        showGroupCounts
        showFooter
        options={groupedFruits}
        value={["apple"]}
      />
    ),
    drive: () => fireEvent.click(screen.getByRole("combobox")),
  },
  {
    name: "a field with its popover open on text that matches nothing",
    element: <FieldForm name="fruit" label="Fruit" options={fruits} />,
    drive: openWithoutMatch,
  },
  {
    name: "a single field with a description and an error",
    element: (
      <FieldForm
        name="fruit"
        label="Fruit"
        description="Seasonal only"
        error="Pick a fruit"
        options={fruits}
      />
    ),
  },
  {
    name: "a multiple field with chips and an error",
    element: (
      <FieldForm
        name="fruits"
        label="Fruits"
        multiple
        error="Pick fewer fruits"
        options={fruits}
        value={["apple", "banana"]}
      />
    ),
  },
  {
    name: "a read-only multiple field",
    element: (
      <FieldForm
        name="fruits"
        label="Fruits"
        multiple
        readOnly
        options={fruits}
        value={["apple", "banana"]}
      />
    ),
  },
  {
    name: "a disabled single field",
    element: (
      <FieldForm
        name="fruit"
        label="Fruit"
        disabled
        options={fruits}
        value="apple"
      />
    ),
  },
  {
    name: "a disabled multiple field with chips",
    element: (
      <FieldForm
        name="fruits"
        label="Fruits"
        multiple
        disabled
        options={fruits}
        value={["apple", "banana"]}
      />
    ),
  },
];

describe("ComboboxInput accessibility checks", () => {
  it.each(states)(
    "has no axe violation as $name",
    async ({ element, drive }) => {
      const { container } = render(element);
      drive?.();
      await expectNoAxeViolations(container);
    },
  );
});
