import type { Meta, StoryObj } from "@storybook/react-vite";
import * as fixtures from "storybook/fixtures.options.js";
import { SelectInput } from "./SelectInput.js";

// Presentational stories render the input directly, with no form decorator.
const meta = {
  title: "subcomponents/SelectInput",
  component: SelectInput,
} satisfies Meta<typeof SelectInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { name: "select", options: fixtures.fruits },
};

export const WithOptionGroups: Story = {
  args: { name: "select_groups", options: fixtures.fruitGroups },
};

export const WithChildren: Story = {
  args: {
    name: "select_children",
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
  args: { name: "select_disabled", options: fixtures.fruits, disabled: true },
};
