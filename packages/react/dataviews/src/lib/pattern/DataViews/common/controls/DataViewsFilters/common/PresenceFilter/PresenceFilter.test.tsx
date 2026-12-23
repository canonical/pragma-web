import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PresenceFilter from "./PresenceFilter.js";
import type { PresenceFilterProps } from "./types.js";

const CONTROL: PresenceFilterProps["control"] = {
  kind: "presence",
  id: "owner:isSet",
  label: "Owner",
  name: "owner__isSet",
  choices: [
    {
      id: "any",
      label: "Any",
      value: "",
      checked: true,
      disabled: false,
      count: null,
    },
    {
      id: "set",
      label: "Has a value",
      value: "true",
      checked: false,
      disabled: false,
      count: "3",
    },
    {
      id: "unset",
      label: "Has no value",
      value: "false",
      checked: false,
      disabled: true,
      count: null,
    },
  ],
  further: [],
};

const mount = (props: Partial<PresenceFilterProps> = {}) => {
  const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
  render(<PresenceFilter control={CONTROL} filters={filters} {...props} />);
  return filters;
};

describe("PresenceFilter", () => {
  it("draws a radio per choice under its legend, described by its count", () => {
    mount();
    expect(screen.getByRole("group", { name: "Owner" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Any" })).toBeChecked();
    const set = screen.getByRole("radio", { name: "Has a value" });
    expect(set).toHaveAttribute("name", "owner__isSet");
    expect(set).toHaveAttribute("value", "true");
    expect(set).toHaveAccessibleDescription("3");
    expect(screen.getByRole("radio", { name: "Has no value" })).toBeDisabled();
  });

  it("runs the radio chosen", () => {
    const { choose } = mount();
    fireEvent.click(screen.getByRole("radio", { name: "Has a value" }));
    expect(choose).toHaveBeenCalledExactlyOnceWith("set");
  });

  it("groups its radios under one name of its own without an address, once scripts run", () => {
    // Radios group by their name: without one, Tab stops on each radio.
    const control = { ...CONTROL, name: null };
    mount({ control });
    const names = screen
      .getAllByRole<HTMLInputElement>("radio")
      .map(({ name }) => name);
    expect(new Set(names).size).toBe(1);
    expect(names).not.toContain("");
    const filters = { choose: vi.fn(), type: vi.fn(), match: vi.fn() };
    expect(
      renderToString(<PresenceFilter control={control} filters={filters} />),
    ).not.toContain("name=");
  });

  it("passes native props to its group, keeping its own class first", () => {
    mount({ className: "extra", id: "one" });
    const group = screen.getByRole("group");
    expect(group).toHaveAttribute("id", "one");
    expect(group).toHaveClass("ds data-views-filters-presence extra", {
      exact: true,
    });
  });
});
