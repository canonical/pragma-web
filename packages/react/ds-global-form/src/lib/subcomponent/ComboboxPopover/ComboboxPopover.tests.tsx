import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import Component from "../../../testing/ComboboxPopoverHost.js";
import type { ComboboxItem } from "./types.js";

const flatItems: ComboboxItem[] = [
  { value: "alpha", label: "Alpha", count: 3 },
  { value: "beta", label: "Beta", count: 20 },
  { value: "gamma", label: "Gamma", disabled: true, count: 5 },
];

const groupedItems: ComboboxItem[] = [
  {
    id: "g1",
    label: "Group 1",
    defaultExpanded: false,
    options: [
      { value: "g1-a", label: "Item 1.1", count: 4 },
      { value: "g1-b", label: "Item 1.2", count: 6 },
    ],
  },
  {
    id: "g2",
    label: "Group 2",
    defaultExpanded: true,
    options: [
      { value: "g2-a", label: "Item 2.1", count: 20 },
      { value: "g2-b", label: "Item 2.2", count: 10 },
      { value: "g2-c", label: "Item 2.3", count: 24 },
    ],
  },
  { value: "standalone", label: "Standalone" },
];

describe("ComboboxPopover", () => {
  describe("rendering and prop forwarding", () => {
    it("renders flat options in a listbox with the ds combobox-popover class", () => {
      const { container } = render(
        <Component
          items={flatItems}
          listLabel="Choices"
          className="custom-class"
          data-testid="popover"
        />,
      );

      const root = screen.getByTestId("popover");
      expect(root).toHaveClass("ds", "combobox-popover", "custom-class");

      const listbox = screen.getByRole("listbox", { name: "Choices" });
      expect(within(listbox).getAllByRole("option")).toHaveLength(3);
      expect(screen.getByText("20")).toHaveClass("count");
      expect(container.querySelector(".footer")).toBeNull();
    });

    it("forwards object and callback refs to the root div without leaking own props", () => {
      const objRef = createRef<HTMLDivElement>();
      render(
        <Component
          ref={objRef}
          items={flatItems}
          showFooter
          showGroupCounts
          data-testid="popover"
        />,
      );
      expect(objRef.current).toBe(screen.getByTestId("popover"));
      expect(objRef.current).not.toHaveAttribute("showFooter");
      expect(objRef.current).not.toHaveAttribute("showGroupCounts");

      const cbRef = vi.fn();
      render(<Component ref={cbRef} items={flatItems} />);
      expect(cbRef).toHaveBeenCalledWith(expect.any(HTMLDivElement));
    });

    it("hides inline when open is false and syncs native popover methods when popover is set", () => {
      const { rerender } = render(
        <Component items={flatItems} open={false} data-testid="inline" />,
      );
      expect(screen.getByTestId("inline")).toHaveAttribute("hidden");

      rerender(<Component items={flatItems} open data-testid="inline" />);
      expect(screen.getByTestId("inline")).not.toHaveAttribute("hidden");

      let isPopoverOpen = false;
      const showPopover = vi.fn(() => {
        isPopoverOpen = true;
      });
      const hidePopover = vi.fn(() => {
        isPopoverOpen = false;
      });
      const popRef = createRef<HTMLDivElement>();
      const { rerender: rerenderPopover } = render(
        <Component
          ref={popRef}
          items={flatItems}
          popover="manual"
          open={false}
        />,
      );
      if (popRef.current) {
        const nativeMatches = popRef.current.matches.bind(popRef.current);
        vi.spyOn(popRef.current, "matches").mockImplementation((selector) =>
          selector === ":popover-open"
            ? isPopoverOpen
            : nativeMatches(selector),
        );
        popRef.current.showPopover = showPopover;
        popRef.current.hidePopover = hidePopover;
      }
      rerenderPopover(
        <Component ref={popRef} items={flatItems} popover="manual" open />,
      );
      expect(showPopover).toHaveBeenCalledTimes(1);

      rerenderPopover(
        <Component
          ref={popRef}
          items={flatItems}
          popover="manual"
          open={false}
        />,
      );
      expect(hidePopover).toHaveBeenCalledTimes(1);
    });

    it("renders the empty state instead of the list when there are no options", () => {
      render(<Component items={[]} />);
      expect(screen.getByText("No matching options")).toBeVisible();
      expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("supports custom emptyState content and rootPath on icons", () => {
      const { container } = render(
        <>
          <Component items={[]} emptyState={<span>Nothing found</span>} />
          <Component
            items={flatItems}
            multiple
            selectedValues={["alpha"]}
            rootPath="/custom-icons"
          />
        </>,
      );
      expect(screen.getByText("Nothing found")).toBeVisible();
      expect(container.querySelector("use")).toHaveAttribute(
        "href",
        "/custom-icons/checkmark.svg#checkmark",
      );
    });
  });

  describe("single and multiple selection", () => {
    it("selects a single option on click and ignores disabled options", () => {
      const onSelectedValuesChange = vi.fn();

      render(
        <Component
          items={flatItems}
          selectedValues={["alpha"]}
          onSelectedValuesChange={onSelectedValuesChange}
        />,
      );

      expect(screen.getByRole("option", { name: /Alpha/ })).toHaveAttribute(
        "aria-selected",
        "true",
      );

      const beta = screen.getByRole("option", { name: /Beta/ });
      expect(fireEvent.mouseDown(beta)).toBe(false);
      fireEvent.click(beta);
      expect(onSelectedValuesChange).toHaveBeenCalledWith(["beta"]);

      const gamma = screen.getByRole("option", { name: /Gamma/ });
      expect(gamma).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(gamma);
      expect(onSelectedValuesChange).toHaveBeenCalledTimes(1);
    });

    it("toggles options in multi-select mode and sets aria-multiselectable", () => {
      const onSelectedValuesChange = vi.fn();
      render(
        <Component
          items={flatItems}
          multiple
          selectedValues={["alpha"]}
          onSelectedValuesChange={onSelectedValuesChange}
        />,
      );

      expect(screen.getByRole("listbox")).toHaveAttribute(
        "aria-multiselectable",
        "true",
      );

      fireEvent.click(screen.getByRole("option", { name: /Beta/ }));
      expect(onSelectedValuesChange).toHaveBeenLastCalledWith([
        "alpha",
        "beta",
      ]);

      fireEvent.click(screen.getByRole("option", { name: /Alpha/ }));
      expect(onSelectedValuesChange).toHaveBeenLastCalledWith([]);
    });
  });

  describe("category groups", () => {
    it("expands and collapses groups and draws tri-state group checkboxes with badges", () => {
      const onSelectedValuesChange = vi.fn();
      const { rerender } = render(
        <Component
          items={groupedItems}
          multiple
          showGroupCounts
          selectedValues={["g2-a", "g2-b"]}
          onSelectedValuesChange={onSelectedValuesChange}
        />,
      );

      expect(screen.queryByRole("option", { name: /Item 1\.1/ })).toBeNull();
      expect(screen.getByRole("option", { name: /Item 2\.1/ })).toBeVisible();
      expect(screen.getByRole("option", { name: "Standalone" })).toBeVisible();

      const selectGroup2 = screen.getByRole("option", {
        name: "Select all in Group 2, 2 of 3 selected",
      });
      expect(selectGroup2).toHaveAttribute("aria-selected", "false");
      // The style sheet fills the checkbox by this class.
      expect(selectGroup2).toHaveClass("indeterminate");
      expect(selectGroup2.querySelector("use")).toHaveAttribute(
        "href",
        "/icons/minus.svg#minus",
      );
      expect(screen.getByText("2")).toHaveClass("ds", "badge");

      fireEvent.click(screen.getByRole("option", { name: "Expand Group 1" }));
      expect(screen.getByRole("option", { name: /Item 1\.1/ })).toBeVisible();

      fireEvent.click(selectGroup2);
      expect(onSelectedValuesChange).toHaveBeenCalledWith([
        "g2-a",
        "g2-b",
        "g2-c",
      ]);

      fireEvent.click(screen.getByRole("option", { name: "Collapse Group 2" }));
      expect(screen.queryByRole("option", { name: /Item 2\.1/ })).toBeNull();

      rerender(
        <Component
          items={groupedItems}
          multiple
          selectedValues={["g2-a", "g2-b", "g2-c"]}
          onSelectedValuesChange={onSelectedValuesChange}
        />,
      );
      const deselectGroup2 = screen.getByRole("option", {
        name: "Select all in Group 2",
      });
      expect(deselectGroup2).toHaveAttribute("aria-selected", "true");
      fireEvent.click(deselectGroup2);
      expect(onSelectedValuesChange).toHaveBeenLastCalledWith([]);
    });

    it("counts no part of a group that is selected but for a disabled option", () => {
      const items: ComboboxItem[] = [
        {
          label: "Berries",
          options: [
            { value: "a", label: "Acai" },
            { value: "b", label: "Blueberry" },
            { value: "c", label: "Cranberry", disabled: true },
          ],
        },
      ];
      const { rerender } = render(
        <Component items={items} multiple selectedValues={["a", "b"]} />,
      );
      expect(
        screen.getByRole("option", { name: "Select all in Berries" }),
      ).toHaveAttribute("aria-selected", "true");

      rerender(
        <Component items={items} multiple selectedValues={["a", "c"]} />,
      );
      expect(
        screen.getByRole("option", {
          name: "Select all in Berries, 2 of 3 selected",
        }),
      ).toHaveAttribute("aria-selected", "false");
    });

    it("puts the options of all groups in one listbox, with nothing in it to focus", () => {
      render(<Component items={groupedItems} multiple listLabel="Choices" />);
      const listbox = screen.getByRole("listbox", { name: "Choices" });
      expect(listbox.querySelector("button, input, [tabindex='0']")).toBeNull();
      expect(
        within(listbox)
          .getAllByRole("group")
          .map((group) => within(group).getAllByRole("option").length),
      ).toEqual([2, 5]);
      expect(
        within(listbox).getByRole("group", { name: "Group 2" }),
      ).toBeInTheDocument();
    });

    it("draws the header of a non-selectable group as a single option and respects explicit group count", () => {
      render(
        <Component
          items={[
            {
              id: "ns",
              label: "Non-selectable",
              selectable: false,
              count: 42,
              options: [{ value: "x", label: "Option X" }],
            },
          ]}
          multiple
        />,
      );

      expect(screen.queryByRole("option", { name: /^Select all/ })).toBeNull();
      const header = screen.getByRole("option", {
        name: "Collapse Non-selectable",
      });
      expect(header).toHaveAccessibleDescription("42");
      expect(within(header).getByText("42")).toHaveClass("ds", "badge");

      fireEvent.click(header);
      expect(header).toHaveAccessibleName("Expand Non-selectable");
      expect(screen.queryByRole("option", { name: "Option X" })).toBeNull();
    });

    it("disables interaction on disabled groups", () => {
      const onSelectedValuesChange = vi.fn();
      render(
        <Component
          items={[
            {
              id: "disabled-g",
              label: "Locked group",
              disabled: true,
              options: [{ value: "locked-1", label: "Locked 1" }],
            },
          ]}
          multiple
          onSelectedValuesChange={onSelectedValuesChange}
        />,
      );

      expect(
        screen.getByRole("option", { name: "Collapse Locked group" }),
      ).toHaveAttribute("aria-disabled", "true");
      const selectAll = screen.getByRole("option", {
        name: "Select all in Locked group",
      });
      expect(
        screen.getByRole("group", { name: "Locked group" }),
      ).toHaveAttribute("aria-disabled", "true");
      expect(selectAll).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(selectAll);
      fireEvent.click(screen.getByRole("option", { name: "Locked 1" }));
      expect(onSelectedValuesChange).not.toHaveBeenCalled();
    });
  });

  describe("footer actions", () => {
    it("hides Select all in single-select mode while keeping Clear available", () => {
      const onSelectedValuesChange = vi.fn();
      render(
        <Component
          items={flatItems}
          multiple={false}
          showFooter
          selectedValues={["alpha"]}
          onSelectedValuesChange={onSelectedValuesChange}
        />,
      );

      expect(screen.queryByRole("button", { name: "Select all" })).toBeNull();
      const clearBtn = screen.getByRole("button", { name: "Clear" });
      expect(clearBtn).toBeEnabled();
      fireEvent.click(clearBtn);
      expect(onSelectedValuesChange).toHaveBeenCalledWith([]);
    });

    it("renders checked group state, leading ungrouped items, listLabelledBy, and callback-only Reset", () => {
      const onReset = vi.fn();
      render(
        <>
          <span id="heading">Categories</span>
          <Component
            items={[
              { value: "top", label: "Top option" },
              {
                id: "all-checked",
                label: "All checked",
                options: [{ value: "c1", label: "Checked 1" }],
              },
            ]}
            multiple
            showFooter
            listLabelledBy="heading"
            selectedValues={["c1"]}
            onReset={onReset}
          />
        </>,
      );

      expect(
        screen.getByRole("option", { name: "Select all in All checked" }),
      ).toHaveAttribute("aria-selected", "true");
      expect(screen.getByRole("option", { name: "Top option" })).toBeVisible();

      fireEvent.click(screen.getByRole("button", { name: "Reset" }));
      expect(onReset).toHaveBeenCalledTimes(1);
    });

    it("enables and triggers Select all, Clear, and optional Reset", () => {
      const onSelectedValuesChange = vi.fn();
      const onReset = vi.fn();

      const { rerender } = render(
        <Component
          items={flatItems}
          multiple
          showFooter
          selectedValues={["alpha"]}
          initialSelectedValues={["beta"]}
          onSelectedValuesChange={onSelectedValuesChange}
          onReset={onReset}
        />,
      );

      const selectAllBtn = screen.getByRole("button", { name: "Select all" });
      const clearBtn = screen.getByRole("button", { name: "Clear" });
      const resetBtn = screen.getByRole("button", { name: "Reset" });

      expect(selectAllBtn).toBeEnabled();
      expect(clearBtn).toBeEnabled();
      expect(resetBtn).toBeEnabled();

      fireEvent.click(selectAllBtn);
      expect(onSelectedValuesChange).toHaveBeenLastCalledWith([
        "alpha",
        "beta",
      ]);

      fireEvent.click(clearBtn);
      expect(onSelectedValuesChange).toHaveBeenLastCalledWith([]);

      fireEvent.click(resetBtn);
      expect(onSelectedValuesChange).toHaveBeenLastCalledWith(["beta"]);
      expect(onReset).toHaveBeenCalledTimes(1);

      rerender(
        <Component
          items={flatItems}
          multiple
          showFooter
          selectedValues={["alpha", "beta"]}
          initialSelectedValues={["alpha", "beta"]}
          onSelectedValuesChange={onSelectedValuesChange}
        />,
      );
      expect(screen.getByRole("button", { name: "Select all" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();

      rerender(
        <Component items={flatItems} multiple showFooter selectedValues={[]} />,
      );
      expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();
      expect(screen.queryByRole("button", { name: "Reset" })).toBeNull();
    });
  });
});
