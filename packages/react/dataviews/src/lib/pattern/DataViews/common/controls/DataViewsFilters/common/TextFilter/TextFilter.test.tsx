import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TextFilter from "./TextFilter.js";
import type { TextFilterProps } from "./types.js";

const CONTROL: TextFilterProps["control"] = {
  kind: "text",
  id: "name:0",
  label: "Name contains",
  name: "name__contains",
  value: "web",
  readOnly: false,
  invalid: false,
  message: null,
  clear: { id: "clear", label: "Clear Name contains" },
  match: {
    id: "match",
    label: "How Name matches",
    current: "contains",
    options: [
      { operator: "contains", label: "Name contains", disabled: false },
      { operator: "is", label: "Name is", disabled: false },
      { operator: "endsWith", label: "Name ends with", disabled: true },
    ],
  },
  further: [],
};

const mount = (props: Partial<TextFilterProps> = {}) => {
  const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
  const { container } = render(
    <TextFilter control={CONTROL} filters={filters} {...props} />,
  );
  return { ...filters, root: container.firstElementChild };
};

describe("TextFilter", () => {
  it("hands over what is typed, and clears what applies", () => {
    const { type, choose } = mount();
    const input = screen.getByRole("textbox", { name: "Name contains" });
    expect(input).toHaveValue("web");
    expect(input).toHaveAttribute("name", "name__contains");
    fireEvent.change(input, { target: { value: "db" } });
    expect(type).toHaveBeenCalledExactlyOnceWith("name:0", "db");
    fireEvent.click(
      screen.getByRole("button", { name: "Clear Name contains" }),
    );
    expect(choose).toHaveBeenCalledExactlyOnceWith("clear");
  });

  it("chooses how it matches", () => {
    const { match } = mount();
    const select = screen.getByRole("combobox", { name: "How Name matches" });
    expect(select).toHaveValue("contains");
    expect(
      screen.getByRole("option", { name: "Name ends with" }),
    ).toBeDisabled();
    fireEvent.change(select, { target: { value: "is" } });
    expect(match).toHaveBeenCalledExactlyOnceWith("match", "is");
  });

  it("is described by why it does not apply, with no Clear or choice where it has none", () => {
    mount({
      control: {
        ...CONTROL,
        name: null,
        readOnly: true,
        invalid: true,
        message: "Refused.",
        clear: null,
        match: null,
      },
    });
    const input = screen.getByRole("textbox");
    expect(input).toHaveAccessibleDescription("Refused.");
    expect(input).toBeInvalid();
    expect(input).toHaveAttribute("readonly");
    expect(input).not.toHaveAttribute("name");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("passes native props to its root, keeping its own class first", () => {
    const { root } = mount({ className: "extra", id: "one" });
    expect(root).toHaveAttribute("id", "one");
    expect(root).toHaveClass("ds data-views-filters-text extra", {
      exact: true,
    });
  });
});
