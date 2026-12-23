import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChoicesFilter from "./ChoicesFilter.js";
import type { ChoicesFilterProps } from "./types.js";

const OPTION = { disabled: false, count: null };

const CONTROL: ChoicesFilterProps["control"] = {
  kind: "choices",
  id: "status:isNone",
  label: "Status is none of",
  name: "status__isNone",
  options: [
    {
      ...OPTION,
      id: "failed",
      label: "Failed",
      value: "failed",
      checked: true,
      count: "2",
    },
    {
      ...OPTION,
      id: "ready",
      label: "Ready",
      value: "ready",
      checked: false,
      disabled: true,
    },
  ],
  switch: { id: "switch", label: "Match any of these instead", href: null },
  further: [],
};

const mount = (props: Partial<ChoicesFilterProps> = {}) => {
  const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
  render(<ChoicesFilter control={CONTROL} filters={filters} {...props} />);
  return filters;
};

describe("ChoicesFilter", () => {
  it("draws a checkbox per option under its legend, described by its count", () => {
    mount();
    expect(
      screen.getByRole("group", { name: "Status is none of" }),
    ).toBeInTheDocument();
    const failed = screen.getByRole("checkbox", { name: "Failed" });
    expect(failed).toBeChecked();
    expect(failed).toHaveAttribute("name", "status__isNone");
    expect(failed).toHaveAttribute("value", "failed");
    expect(failed).toHaveAccessibleDescription("2");
    const ready = screen.getByRole("checkbox", { name: "Ready" });
    expect(ready).not.toBeChecked();
    expect(ready).toBeDisabled();
    expect(ready).not.toHaveAttribute("aria-describedby");
  });

  it("runs its checkboxes and its switch", () => {
    const { choose } = mount();
    fireEvent.click(screen.getByRole("checkbox", { name: "Failed" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Match any of these instead" }),
    );
    expect(choose.mock.calls).toEqual([["failed"], ["switch"]]);
  });

  it("has no name and no switch where it has none", () => {
    mount({ control: { ...CONTROL, name: null, switch: null } });
    expect(
      screen.getByRole("checkbox", { name: "Failed" }),
    ).not.toHaveAttribute("name");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("passes native props to its group, keeping its own class first", () => {
    mount({ className: "extra", id: "one" });
    const group = screen.getByRole("group");
    expect(group).toHaveAttribute("id", "one");
    expect(group).toHaveClass("ds data-views-filters-choices extra", {
      exact: true,
    });
  });
});
