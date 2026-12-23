/** One step of "Add filter" as a listbox: its names, its marks, its stop. */
import type { QueryBarSheetState } from "@canonical/dataviews-core/bindings";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import StepListbox from "./StepListbox.js";

type List = Extract<QueryBarSheetState["walk"], { readonly kind: "list" }>;

/** The fields of a step, the second chosen before. */
const FIELDS: List = {
  step: "field",
  kind: "list",
  id: "list",
  label: "Choose a field",
  fault: null,
  multiple: false,
  loading: false,
  emptyText: null,
  tabStop: "pool",
  options: [
    {
      id: "status",
      label: "status",
      hint: "12 machines",
      name: "status, 12 machines",
      selected: false,
    },
    { id: "pool", label: "pool", hint: null, name: "pool", selected: true },
  ],
};

const mount = (list: Partial<List> = {}) => {
  const onChoose = vi.fn();
  const { container } = render(
    <StepListbox
      list={{ ...FIELDS, ...list }}
      onChoose={onChoose}
      className="extra"
      aria-describedby="why"
    />,
  );
  return { onChoose, container, listbox: screen.getByRole("listbox") };
};

describe("StepListbox", () => {
  it("is a listbox named by its step, one option in the tab order", () => {
    const { listbox, container } = mount();
    expect(listbox).toHaveAccessibleName("Choose a field");
    expect(listbox).toHaveClass(
      "ds",
      "data-views-query-bar-step-listbox",
      "extra",
    );
    expect(listbox).toHaveAttribute("aria-describedby", "why");
    expect(listbox).not.toHaveAttribute("aria-multiselectable");
    expect(listbox).not.toHaveAttribute("aria-busy");
    expect(listbox).not.toHaveAttribute("tabindex");
    const [status, pool] = screen.getAllByRole("option");
    expect(status).toHaveAccessibleName("status, 12 machines");
    expect(status).toHaveAttribute("tabindex", "-1");
    // One: only the option chosen says so.
    expect(status).not.toHaveAttribute("aria-selected");
    expect(pool).toHaveAttribute("aria-selected", "true");
    expect(pool).toHaveAttribute("tabindex", "0");
    expect(container.querySelector(".mark")).toBeNull();
    expect(container.querySelectorAll(".hint")).toHaveLength(1);
  });

  it("chooses the option a reader clicks", () => {
    const { onChoose } = mount();
    fireEvent.click(screen.getByText("12 machines"));
    expect(onChoose).toHaveBeenCalledExactlyOnceWith("status");
  });

  it("with several, is multiselectable, every option saying whether it is chosen", () => {
    const { listbox, container } = mount({ multiple: true });
    expect(listbox).toHaveAttribute("aria-multiselectable", "true");
    expect(
      screen
        .getAllByRole("option")
        .map((option) => option.getAttribute("aria-selected")),
    ).toEqual(["false", "true"]);
    expect(container.querySelectorAll(".mark")).toHaveLength(2);
  });

  it("with no option, holds the stop itself and says why", () => {
    const { listbox } = mount({
      options: [],
      loading: true,
      emptyText: "Loading suggestions",
      tabStop: "list",
    });
    expect(listbox).toHaveAttribute("tabindex", "0");
    expect(listbox).toHaveAttribute("aria-busy", "true");
    expect(listbox).toHaveAccessibleDescription("Loading suggestions");
  });
});
