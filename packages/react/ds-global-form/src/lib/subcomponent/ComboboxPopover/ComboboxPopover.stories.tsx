import { Button } from "@canonical/react-ds-global";
import type { Meta, StoryFn, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  categorizedItems,
  disabledItems,
  flatItemsWithCounts,
  longFlatItems,
  nonSelectableGroupItems,
} from "../../../storybook/combobox-popover/fixtures.js";
import Component from "./ComboboxPopover.js";
import type { ComboboxPopoverProps } from "./types.js";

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
    listLabel: "Options",
  },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

const InteractiveTemplate: StoryFn<ComboboxPopoverProps> = (args) => {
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

/** Flat single-select options list without search or footer. */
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

/** Complete popover with search input, scrollable 8-row list, and sticky Select all / Clear / Reset footer. */
export const WithSearchAndFooter: Story = {
  render: InteractiveTemplate,
  args: {
    items: longFlatItems,
    multiple: true,
    showSearch: true,
    showFooter: true,
    selectedValues: ["item-1", "item-3"],
    initialSelectedValues: ["item-1"],
  },
};

/** Categorized filter popover combining search, collapsible groups, live badges, and footer actions. */
export const CategorizedWithSearchAndFooter: Story = {
  render: InteractiveTemplate,
  args: {
    items: categorizedItems,
    multiple: true,
    showSearch: true,
    showGroupCounts: true,
    showFooter: true,
    selectedValues: ["item-2-1", "item-2-2"],
    initialSelectedValues: ["item-2-1"],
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
    showSearch: true,
    showFooter: true,
    searchValue: "nonexistent",
  },
};

/** Native top-layer popover opened and closed from a trigger button. */
export const NativePopoverOverlay: Story = {
  parameters: {
    docs: {
      story: {
        inline: false,
        iframeHeight: "480px",
      },
    },
  },
  render: (args) => {
    const [open, setOpen] = useState(false);
    const [selectedValues, setSelectedValues] = useState<string[]>([
      "item-2-1",
    ]);

    return (
      <div>
        <Button
          type="button"
          importance="secondary"
          style={
            { anchorName: "--story-combobox-trigger" } as React.CSSProperties
          }
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? "Close options" : `Filter (${selectedValues.length})`}
        </Button>
        <Component
          {...args}
          items={categorizedItems}
          multiple
          showSearch
          showGroupCounts
          showFooter
          popover="manual"
          open={open}
          selectedValues={selectedValues}
          initialSelectedValues={["item-2-1"]}
          onSelectedValuesChange={setSelectedValues}
          style={
            {
              positionAnchor: "--story-combobox-trigger",
              inlineSize: "300px",
            } as React.CSSProperties
          }
        />
      </div>
    );
  },
};
