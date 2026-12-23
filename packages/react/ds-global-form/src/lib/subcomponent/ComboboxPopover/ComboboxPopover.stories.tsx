import type { Meta, StoryFn, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { userEvent } from "storybook/test";
import {
  categorizedItems,
  disabledItems,
  flatItemsWithCounts,
  longFlatItems,
  nonSelectableGroupItems,
} from "../../../storybook/combobox-popover/fixtures.js";
import type { ComboboxPopoverHostProps } from "../../../testing/ComboboxPopoverHost.js";
import Component from "../../../testing/ComboboxPopoverHost.js";

const meta = {
  title: "subcomponents/ComboboxPopover",
  component: Component,
  decorators: [
    (Story) => (
      <div style={{ maxInlineSize: "300px" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    items: longFlatItems.slice(0, 6),
  },
  // The field says which list it drives once it is open.
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("combobox"));
  },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

const InteractiveTemplate: StoryFn<ComboboxPopoverHostProps> = (args) => {
  const [selectedValues, setSelectedValues] = useState<string[]>([
    ...(args.selectedValues ?? []),
  ]);
  return (
    <Component
      {...args}
      selectedValues={selectedValues}
      onSelectedValuesChange={setSelectedValues}
    />
  );
};

/** Flat single-select options list without a footer. */
export const Default: Story = {
  render: InteractiveTemplate,
  args: {
    items: longFlatItems.slice(0, 6),
    selectedValues: ["item-2"],
  },
};

/** Multi-select flat list with checkboxes, bold selected labels, and trailing muted counts. */
export const MultiSelectWithCounts: Story = {
  render: InteractiveTemplate,
  args: {
    items: flatItemsWithCounts,
    multiple: true,
    selectedValues: ["item-2"],
  },
};

/** Collapsible category groups with tri-state checkboxes, group count badges, and ungrouped options. */
export const GroupedCategories: Story = {
  render: InteractiveTemplate,
  args: {
    items: categorizedItems,
    multiple: true,
    showGroupCounts: true,
    selectedValues: ["item-2-1", "item-2-2"],
  },
};

/** Category groups that expand and collapse without group-level selection checkboxes. */
export const NonSelectableGroups: Story = {
  render: InteractiveTemplate,
  args: {
    items: nonSelectableGroupItems,
    multiple: true,
    selectedValues: ["eu-west-1"],
  },
};

/** Disabled category group and disabled options in selected and unselected states. */
export const DisabledStates: Story = {
  args: {
    items: disabledItems,
    multiple: true,
    showGroupCounts: true,
    selectedValues: ["d-2-1", "d-2-2"],
  },
};

/** Empty state shown in place of the list when no options match. */
export const EmptyState: Story = {
  args: {
    items: [],
    showFooter: true,
  },
};
