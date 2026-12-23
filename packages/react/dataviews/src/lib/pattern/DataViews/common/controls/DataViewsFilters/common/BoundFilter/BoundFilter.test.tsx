import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import BoundFilter from "./BoundFilter.js";
import type { BoundFilterProps } from "./types.js";

const CONTROL: BoundFilterProps["control"] = {
  kind: "number",
  id: "cpu:gte",
  label: "CPU from",
  name: "cpu__gte",
  type: "number",
  min: 0,
  max: 64,
  value: "4",
  readOnly: false,
  invalid: false,
  message: null,
  hint: null,
  clear: { id: "clear", label: "Clear CPU from" },
  further: [],
};

const mount = (props: Partial<BoundFilterProps> = {}) => {
  const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
  const { container } = render(
    <BoundFilter control={CONTROL} filters={filters} {...props} />,
  );
  return { ...filters, root: container.firstElementChild };
};

describe("BoundFilter", () => {
  it("is a native number input carrying the schema's limits", () => {
    mount();
    const input = screen.getByRole("spinbutton", { name: "CPU from" });
    expect(input).toHaveValue(4);
    expect(input).toHaveAttribute("name", "cpu__gte");
    expect(input).toHaveAttribute("min", "0");
    expect(input).toHaveAttribute("max", "64");
    expect(input).toHaveAttribute("step", "any");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("is a date input, or text, without limits", () => {
    const control = { ...CONTROL, min: null, max: null, name: null };
    mount({ control: { ...control, type: "date", value: "2026-01-01" } });
    const date = screen.getByLabelText("CPU from");
    expect(date).toHaveAttribute("type", "date");
    for (const name of ["min", "max", "step", "name"]) {
      expect(date).not.toHaveAttribute(name);
    }
  });

  it("hands over what is typed, and whether the field can read it", () => {
    const { type } = mount();
    const input = screen.getByRole("spinbutton");
    fireEvent.change(input, { target: { value: "16" } });
    expect(type).toHaveBeenLastCalledWith("cpu:gte", "16", true);
    Object.defineProperty(input, "validity", { value: { badInput: true } });
    fireEvent.change(input, { target: { value: "" } });
    expect(type).toHaveBeenLastCalledWith("cpu:gte", "", false);
  });

  it("is described by its hint and by why it does not apply", () => {
    mount({
      control: {
        ...CONTROL,
        hint: "Lowest: 2",
        message: "Not a number.",
        invalid: true,
      },
    });
    const input = screen.getByRole("spinbutton");
    expect(input).toHaveAccessibleDescription("Lowest: 2 Not a number.");
    expect(input).toBeInvalid();
    expect(screen.getByRole("status")).toHaveTextContent("Not a number.");
  });

  it("clears what applies, and offers no Clear while nothing does", () => {
    const { choose } = mount();
    fireEvent.click(screen.getByRole("button", { name: "Clear CPU from" }));
    expect(choose).toHaveBeenCalledExactlyOnceWith("clear");
  });

  it("offers no Clear while nothing applies", () => {
    mount({ control: { ...CONTROL, clear: null } });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("passes native props to its root, keeping its own class first", () => {
    const { root } = mount({ className: "extra", id: "one" });
    expect(root).toHaveAttribute("id", "one");
    expect(root).toHaveClass("ds data-views-filters-bound extra", {
      exact: true,
    });
  });
});
