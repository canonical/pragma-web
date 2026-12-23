import type { Meta, StoryFn, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  categorizedItems,
  flatItemsWithCounts,
  longFlatItems,
} from "../../../storybook/combobox-popover/fixtures.js";
import * as optionFixtures from "../../../storybook/fixtures.options.js";
import Component from "./ComboboxInput.js";
import type { ComboboxInputProps } from "./types.js";

const meta = {
  title: "subcomponents/ComboboxInput",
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
  args: {
    "aria-label": "Fruit",
    options: optionFixtures.fruits,
    placeholder: "Type to filter",
  },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

const ControlledTemplate: StoryFn<ComboboxInputProps> = (args) => {
  const [value, setValue] = useState<string | readonly string[] | undefined>(
    () =>
      args.value !== undefined
        ? Array.isArray(args.value)
          ? [...args.value]
          : args.value
        : args.multiple
          ? []
          : undefined,
  );
  return <Component {...args} value={value} onChange={setValue} />;
};

/** Single-select combobox input with chevron suffix. */
export const Default: Story = {
  render: ControlledTemplate,
  args: {
    "aria-label": "Fruit",
    options: optionFixtures.fruits,
    placeholder: "Select a fruit",
  },
};

/** Multi-select combobox input showing inline removable chips and a count badge suffix. */
export const Multiple: Story = {
  render: ControlledTemplate,
  args: {
    "aria-label": "Options",
    multiple: true,
    options: flatItemsWithCounts,
    value: ["item-1", "item-2"],
    placeholder: "Type to add",
    showFooter: true,
    initialSelectedValues: ["item-1"],
  },
};

/** Multi-select combobox input with collapsible category groups, group count badges, and footer actions. */
export const GroupedWithCountsAndFooter: Story = {
  render: ControlledTemplate,
  args: {
    "aria-label": "Categories",
    multiple: true,
    options: categorizedItems,
    value: ["item-2-1", "item-2-2"],
    placeholder: "Type to add",
    showGroupCounts: true,
    showFooter: true,
    initialSelectedValues: ["item-2-1"],
  },
};

/** Trigger overflow: single-row clipped when closed, wraps up to 3 rows then scrolls when focused. */
export const OverflowChips: Story = {
  render: ControlledTemplate,
  args: {
    "aria-label": "Items",
    multiple: true,
    options: longFlatItems,
    value: [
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
    placeholder: "Type to add",
    showFooter: true,
  },
};

/** Read-only combobox input displaying the lock indicator and non-removable chips. */
export const ReadOnly: Story = {
  args: {
    "aria-label": "Locked selection",
    multiple: true,
    readOnly: true,
    options: longFlatItems,
    value: ["item-1", "item-2"],
  },
};

/** Disabled combobox input in both single and multi-select states. */
export const Disabled: Story = {
  args: {
    "aria-label": "Disabled options",
    multiple: true,
    disabled: true,
    options: longFlatItems,
    value: ["item-1", "item-2"],
  },
};

/** Invalid state highlighting the trigger bottom border and focus ring in the error color. */
export const Invalid: Story = {
  render: ControlledTemplate,
  args: {
    "aria-label": "Invalid selection",
    "aria-invalid": true,
    options: optionFixtures.fruits,
    value: "apple",
  },
};
