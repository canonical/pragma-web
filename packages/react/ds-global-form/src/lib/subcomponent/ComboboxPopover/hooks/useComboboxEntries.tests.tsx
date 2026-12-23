import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ComboboxPopoverHost from "../../../../testing/ComboboxPopoverHost.js";
import type { ComboboxItem } from "../types.js";

const createItems = (defaultExpanded: boolean): ComboboxItem[] => [
  {
    label: "Citrus",
    defaultExpanded,
    options: [
      { value: "lemon", label: "Lemon" },
      { value: "orange", label: "Orange" },
    ],
  },
  {
    label: "Berries",
    defaultExpanded,
    options: [{ value: "strawberry", label: "Strawberry" }],
  },
];

const press = (...keys: string[]) => {
  for (const key of keys) {
    fireEvent.keyDown(screen.getByRole("combobox"), { key });
  }
};

const readActive = () =>
  document.getElementById(
    screen.getByRole("combobox").getAttribute("aria-activedescendant") ?? "",
  );

describe("useComboboxEntries", () => {
  it.each([
    ["ArrowDown", "Lemon", "lemon"],
    ["ArrowUp", "Strawberry", "strawberry"],
  ])(
    "%s then Enter chooses an option, and closes the list",
    (key, name, value) => {
      const onChange = vi.fn();
      render(
        <ComboboxPopoverHost
          items={createItems(true)}
          onSelectedValuesChange={onChange}
        />,
      );
      press(key);
      expect(readActive()).toHaveAccessibleName(name);
      press("Enter");
      expect(onChange).toHaveBeenLastCalledWith([value]);
      expect(screen.getByRole("combobox")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    },
  );

  it("enters at the first header where every group is folded", () => {
    render(<ComboboxPopoverHost items={createItems(false)} />);
    press("ArrowDown");
    expect(readActive()).toHaveAccessibleName("Expand Citrus");
  });

  it.each([false, true])(
    "folds and unfolds a group, and stays on its header (multiple: %s)",
    (multiple) => {
      const onChange = vi.fn();
      render(
        <ComboboxPopoverHost
          items={createItems(false)}
          multiple={multiple}
          onSelectedValuesChange={onChange}
        />,
      );
      press("ArrowDown", "Enter");
      expect(readActive()).toHaveAccessibleName("Collapse Citrus");
      expect(screen.getByRole("option", { name: "Lemon" })).toBeVisible();
      press("Enter");
      expect(readActive()).toHaveAccessibleName("Expand Citrus");
      expect(screen.queryByRole("option", { name: "Lemon" })).toBeNull();
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  it("keeps one group folded when another folds", () => {
    render(<ComboboxPopoverHost items={createItems(true)} />);
    fireEvent.click(screen.getByRole("option", { name: "Collapse Citrus" }));
    fireEvent.click(screen.getByRole("option", { name: "Collapse Berries" }));
    expect(
      screen
        .getAllByRole("option")
        .map((option) => option.getAttribute("aria-label")),
    ).toEqual(["Expand Citrus", "Expand Berries"]);
  });

  it("selects a whole folded group, and stays on its header", () => {
    const onChange = vi.fn();
    render(
      <ComboboxPopoverHost
        items={createItems(false)}
        multiple
        onSelectedValuesChange={onChange}
      />,
    );
    press("ArrowDown", "ArrowDown", "Enter");
    expect(onChange).toHaveBeenLastCalledWith(["lemon", "orange"]);
    expect(readActive()).toHaveAccessibleName("Select all in Citrus");
  });
});
