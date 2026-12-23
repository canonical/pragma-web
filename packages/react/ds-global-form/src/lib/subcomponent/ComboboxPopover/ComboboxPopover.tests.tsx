import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import Component from "./ComboboxPopover.js";
import type { ComboboxItem } from "./types.js";
import { getComboboxOptionId } from "./utils/index.js";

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
      expect(container.querySelector(".search")).toBeNull();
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
      expect(screen.getByRole("status")).toHaveTextContent(
        "No matching options",
      );
      expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("supports custom emptyState content and rootPath on icons", () => {
      const { container } = render(
        <Component
          items={[]}
          showSearch
          rootPath="/custom-icons"
          emptyState={<span>Nothing found</span>}
        />,
      );
      expect(screen.getByRole("status")).toHaveTextContent("Nothing found");
      expect(container.querySelector("use")).toHaveAttribute(
        "href",
        "/custom-icons/search.svg#search",
      );
    });
  });

  describe("single and multiple selection", () => {
    it("selects a single option on click and ignores disabled options", () => {
      const onOptionSelect = vi.fn();
      const onSelectedValuesChange = vi.fn();

      render(
        <Component
          items={flatItems}
          selectedValues={["alpha"]}
          onOptionSelect={onOptionSelect}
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
      expect(onOptionSelect).toHaveBeenCalledWith(flatItems.at(1));
      expect(onSelectedValuesChange).toHaveBeenCalledWith(["beta"]);

      const gamma = screen.getByRole("option", { name: /Gamma/ });
      expect(gamma).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(gamma);
      expect(onOptionSelect).toHaveBeenCalledTimes(1);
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

    it("applies the highlighted class and scrolls the highlighted option into view", () => {
      const scrollIntoView = vi.fn();
      render(
        <Component
          items={flatItems}
          listId="combo-list"
          highlightedValue="beta"
        />,
      );
      const beta = screen.getByRole("option", { name: /Beta/ });
      expect(beta).toHaveAttribute(
        "id",
        getComboboxOptionId("combo-list", "beta"),
      );
      expect(beta).toHaveClass("highlighted");

      beta.scrollIntoView = scrollIntoView;
      const { rerender } = render(
        <Component
          items={flatItems}
          listId="combo-list-2"
          highlightedValue="alpha"
        />,
      );
      const optionEl = document.getElementById(
        getComboboxOptionId("combo-list-2", "beta"),
      );
      if (optionEl) {
        optionEl.scrollIntoView = scrollIntoView;
      }
      rerender(
        <Component
          items={flatItems}
          listId="combo-list-2"
          highlightedValue="beta"
        />,
      );
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    });
  });

  describe("category groups", () => {
    it("expands and collapses groups and renders tri-state group checkboxes with badges", () => {
      const onSelectedValuesChange = vi.fn();
      render(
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

      const group2Checkbox = screen.getByRole("checkbox", {
        name: "Select all in Group 2",
      }) as HTMLInputElement;
      expect(group2Checkbox.checked).toBe(false);
      expect(group2Checkbox.indeterminate).toBe(true);
      expect(screen.getByText("2")).toHaveClass("ds", "badge");

      fireEvent.click(screen.getByRole("button", { name: "Expand Group 1" }));
      expect(screen.getByRole("option", { name: /Item 1\.1/ })).toBeVisible();

      fireEvent.click(group2Checkbox);
      expect(onSelectedValuesChange).toHaveBeenCalledWith([
        "g2-a",
        "g2-b",
        "g2-c",
      ]);

      fireEvent.click(screen.getByRole("button", { name: "Collapse Group 2" }));
      expect(screen.queryByRole("option", { name: /Item 2\.1/ })).toBeNull();
    });

    it("renders non-selectable groups as a single toggle button and respects explicit group count", () => {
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

      expect(screen.queryByRole("checkbox")).toBeNull();
      const headerBtn = screen.getByRole("button", {
        name: /Non-selectable/,
      });
      expect(headerBtn).toHaveAttribute("aria-expanded", "true");
      expect(within(headerBtn).getByText("42")).toHaveClass("ds", "badge");

      fireEvent.click(headerBtn);
      expect(headerBtn).toHaveAttribute("aria-expanded", "false");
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
        screen.getByRole("button", { name: "Collapse Locked group" }),
      ).toBeDisabled();
      expect(
        screen.getByRole("checkbox", { name: "Select all in Locked group" }),
      ).toBeDisabled();
      fireEvent.click(screen.getByRole("option", { name: "Locked 1" }));
      expect(onSelectedValuesChange).not.toHaveBeenCalled();
    });
  });

  describe("search and keyboard navigation", () => {
    it("filters options locally, auto-expands matching groups, and shows empty state when nothing matches", () => {
      render(<Component items={groupedItems} showSearch multiple />);

      const search = screen.getByRole("searchbox", { name: "Search options" });
      fireEvent.change(search, { target: { value: "1.1" } });

      expect(screen.getByRole("option", { name: /Item 1\.1/ })).toBeVisible();
      expect(screen.queryByRole("option", { name: /Item 2\.1/ })).toBeNull();

      fireEvent.change(search, { target: { value: "no-such-item" } });
      expect(screen.getByRole("status")).toHaveTextContent(
        "No matching options",
      );

      fireEvent.keyDown(search, { key: "Escape" });
      expect(search).toHaveValue("");
      expect(screen.getByRole("option", { name: /Item 2\.1/ })).toBeVisible();
    });

    it("navigates flat options with ArrowDown, ArrowUp, Home, End, Enter, and Escape", () => {
      const onSelectedValuesChange = vi.fn();
      const onHighlightChange = vi.fn();
      render(
        <Component
          items={flatItems}
          showSearch
          listId="kb-list"
          onSelectedValuesChange={onSelectedValuesChange}
          onHighlightChange={onHighlightChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Search options" });
      expect(input).toHaveAttribute("aria-controls", "kb-list");

      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(input).toHaveAttribute(
        "aria-activedescendant",
        getComboboxOptionId("kb-list", "alpha"),
      );

      fireEvent.keyDown(input, { key: "End" });
      expect(input).toHaveAttribute(
        "aria-activedescendant",
        getComboboxOptionId("kb-list", "beta"),
      );

      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(input).toHaveAttribute(
        "aria-activedescendant",
        getComboboxOptionId("kb-list", "alpha"),
      );

      fireEvent.keyDown(input, { key: "ArrowUp" });
      expect(input).toHaveAttribute(
        "aria-activedescendant",
        getComboboxOptionId("kb-list", "beta"),
      );

      fireEvent.keyDown(input, { key: "Home" });
      expect(input).toHaveAttribute(
        "aria-activedescendant",
        getComboboxOptionId("kb-list", "alpha"),
      );

      fireEvent.keyDown(input, { key: "Enter" });
      expect(onSelectedValuesChange).toHaveBeenCalledWith(["alpha"]);

      fireEvent.change(input, { target: { value: "al" } });
      fireEvent.keyDown(input, { key: "Escape" });
      expect(input).toHaveValue("");
      expect(onHighlightChange).toHaveBeenLastCalledWith(undefined);
    });

    it("supports controlled searchValue and onSearchChange", () => {
      const onSearchChange = vi.fn();
      render(
        <Component
          items={flatItems}
          showSearch
          searchValue="bet"
          onSearchChange={onSearchChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Search options" });
      expect(input).toHaveValue("bet");
      expect(screen.getAllByRole("option")).toHaveLength(1);

      fireEvent.change(input, { target: { value: "al" } });
      expect(onSearchChange).toHaveBeenCalledWith("al");

      fireEvent.keyDown(input, { key: "Escape" });
      expect(onSearchChange).toHaveBeenLastCalledWith("");
    });

    it("handles controlled highlightedValue and keyboard edge cases", () => {
      const onHighlightChange = vi.fn();
      const onSelectedValuesChange = vi.fn();
      render(
        <Component
          items={flatItems}
          showSearch
          highlightedValue="alpha"
          onHighlightChange={onHighlightChange}
          onSelectedValuesChange={onSelectedValuesChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Search options" });
      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(onHighlightChange).toHaveBeenCalledWith("beta");

      fireEvent.keyDown(input, { key: "Escape" });
      expect(onSelectedValuesChange).not.toHaveBeenCalled();

      const onSearchChange = vi.fn();
      render(
        <Component
          items={[]}
          showSearch
          searchValue="zzz"
          onSearchChange={onSearchChange}
          listLabelledBy="external-label"
        />,
      );
      const emptyInput = screen.getAllByRole("combobox").at(1);
      if (emptyInput) {
        fireEvent.keyDown(emptyInput, { key: "ArrowDown" });
        fireEvent.keyDown(emptyInput, { key: "Escape" });
      }
      expect(onSearchChange).toHaveBeenCalledWith("");
    });

    it("does not resurface stale uncontrolled highlight when controlled highlightedValue resets to undefined", () => {
      const onHighlightChange = vi.fn();
      const { rerender } = render(
        <Component
          items={flatItems}
          showSearch
          listId="ctrl-hl"
          highlightedValue={undefined}
          onHighlightChange={onHighlightChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Search options" });
      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(onHighlightChange).toHaveBeenCalledWith("alpha");
      // Still controlled at undefined, so nothing is highlighted.
      expect(screen.getByRole("option", { name: /Alpha/ })).not.toHaveClass(
        "highlighted",
      );

      rerender(
        <Component
          items={flatItems}
          showSearch
          listId="ctrl-hl"
          highlightedValue="beta"
          onHighlightChange={onHighlightChange}
        />,
      );
      expect(screen.getByRole("option", { name: /Beta/ })).toHaveClass(
        "highlighted",
      );

      rerender(
        <Component
          items={flatItems}
          showSearch
          listId="ctrl-hl"
          highlightedValue={undefined}
          onHighlightChange={onHighlightChange}
        />,
      );
      expect(screen.getByRole("option", { name: /Alpha/ })).not.toHaveClass(
        "highlighted",
      );
      expect(screen.getByRole("option", { name: /Beta/ })).not.toHaveClass(
        "highlighted",
      );
      expect(input).not.toHaveAttribute("aria-activedescendant");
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
      const { container } = render(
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

      const groupCheckbox = screen.getByRole("checkbox", {
        name: "Select all in All checked",
      }) as HTMLInputElement;
      expect(groupCheckbox.checked).toBe(true);
      expect(container.querySelector(".checkbox-glyph")).not.toBeNull();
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
