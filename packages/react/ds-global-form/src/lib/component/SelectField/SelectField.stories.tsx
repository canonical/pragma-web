import type { Meta, StoryObj } from "@storybook/react-vite";
import * as decorators from "storybook/decorators.js";
import * as fixtures from "storybook/fixtures.options.js";
import { SelectField } from "./index.js";

// Field-tier stories run inside a form decorator (label/description/error +
// react-hook-form state).
const meta = {
  title: "components/SelectField",
  component: SelectField,
  decorators: [decorators.form()],
} satisfies Meta<typeof SelectField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { name: "select", label: "Select", options: fixtures.fruits },
};

export const WithOptionGroups: Story = {
  args: {
    name: "select_groups",
    label: "Select",
    options: fixtures.fruitGroups,
  },
};

export const WithChildren: Story = {
  args: {
    name: "select_children",
    label: "Select",
    children: (
      <>
        <option value="">Choose a fruit…</option>
        <optgroup label="Citrus">
          <option value="lemon">Lemon</option>
          <option value="lime">Lime</option>
        </optgroup>
        <optgroup label="Berries">
          <option value="blueberry">Blueberry</option>
          <option value="strawberry">Strawberry</option>
        </optgroup>
      </>
    ),
  },
};

export const Disabled: Story = {
  args: {
    name: "select_disabled",
    label: "Select",
    options: fixtures.fruits,
    disabled: true,
  },
};
