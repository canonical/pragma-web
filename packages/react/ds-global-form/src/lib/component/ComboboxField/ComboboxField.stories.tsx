import type { Meta, StoryObj } from "@storybook/react-vite";
import { FormProvider, useForm } from "react-hook-form";
import {
  categorizedItems,
  longFlatItems,
} from "../../../storybook/combobox-popover/fixtures.js";
import * as decorators from "../../../storybook/decorators.js";
import * as optionFixtures from "../../../storybook/fixtures.options.js";
import Component from "./ComboboxField.js";

const formDecorator = decorators.form({
  defaultValues: {
    fruit: "apple",
    fruits: ["apple", "banana"],
    categories: ["item-2-1", "item-2-2"],
    overflow: [
      "item-1",
      "item-2",
      "item-3",
      "item-4",
      "item-5",
      "item-6",
      "item-7",
      "item-8",
      "item-9",
    ],
    locked: "apple",
    disabled: "banana",
  },
});

const meta = {
  title: "components/ComboboxField",
  component: Component,
  decorators: [
    (Story) => (
      <div style={{ maxInlineSize: "300px" }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      story: {
        inline: false,
        iframeHeight: "480px",
      },
    },
  },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Single-select combobox field bound to a form. */
export const Default: Story = {
  decorators: [formDecorator],
  args: {
    name: "fruit",
    label: "Fruit",
    description: "Type to filter available fruits.",
    placeholder: "Select a fruit",
    options: optionFixtures.fruits,
  },
};

/** Multi-select combobox field with removable chips, count badge, and footer actions. */
export const Multiple: Story = {
  decorators: [formDecorator],
  args: {
    name: "fruits",
    label: "Fruits",
    multiple: true,
    showFooter: true,
    initialSelectedValues: ["apple", "banana"],
    placeholder: "Type to add",
    options: optionFixtures.fruits,
  },
};

/** Categorized multi-select field with collapsible groups, counts, badges, and footer actions. */
export const GroupedWithCountsAndFooter: Story = {
  decorators: [formDecorator],
  args: {
    name: "categories",
    label: "Categories",
    multiple: true,
    showGroupCounts: true,
    showFooter: true,
    initialSelectedValues: ["item-2-1", "item-2-2"],
    placeholder: "Type to add",
    options: categorizedItems,
  },
};

/** Overflowing chips: clipped to one row when closed, wraps to 3 scrollable rows when focused. */
export const OverflowChips: Story = {
  decorators: [formDecorator],
  args: {
    name: "overflow",
    label: "Selected items",
    multiple: true,
    showFooter: true,
    placeholder: "Type to add",
    options: longFlatItems,
  },
};

/** Validation error state showing the error message and danger bottom border. */
export const WithValidationError: Story = {
  render: (args) => {
    const methods = useForm({
      defaultValues: { invalidFruit: "apple" },
      shouldFocusError: false,
      errors: {
        invalidFruit: { type: "manual", message: "Choose a valid option" },
      },
    });
    return (
      <FormProvider {...methods}>
        <form className="ds form subgrid">
          <Component {...args} />
        </form>
      </FormProvider>
    );
  },
  args: {
    name: "invalidFruit",
    label: "Label",
    options: optionFixtures.fruits,
  },
};

/** Read-only combobox field with locked indicator. */
export const ReadOnly: Story = {
  decorators: [formDecorator],
  args: {
    name: "locked",
    label: "Locked fruit",
    readOnly: true,
    options: optionFixtures.fruits,
  },
};

/** Disabled combobox field. */
export const Disabled: Story = {
  decorators: [formDecorator],
  args: {
    name: "disabled",
    label: "Disabled fruit",
    disabled: true,
    options: optionFixtures.fruits,
  },
};
