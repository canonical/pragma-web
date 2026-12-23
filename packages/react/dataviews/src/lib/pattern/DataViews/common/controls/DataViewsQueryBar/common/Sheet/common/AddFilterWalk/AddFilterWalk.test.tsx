/** "Add filter" drawn from the sheet's machine: its root, its keys, its input. */

import { createQueryBarSheet } from "@canonical/dataviews-core/bindings";
import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { type ReactElement, useMemo, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useMachine } from "../../../../../../../../../hooks/index.js";
import { useDataViewsRoot } from "../../../../../../../hooks/index.js";
import DataViews from "../../../../../../../Provider.js";
import { useQueryBar } from "../../../../hooks/index.js";
import AddFilterWalk from "./AddFilterWalk.js";
import type { AddFilterWalkProps } from "./types.js";

/** The walk of a sheet over the machines. */
const mount = (native: Omit<AddFilterWalkProps, "sheet"> = {}) => {
  const { provider } = createMachineProvider();
  function Walk(): ReactElement {
    const root = useDataViewsRoot("DataViewsQueryBar");
    const { machine: bar } = useQueryBar(useRef(null), root);
    const config = useMemo(() => ({ bar }), [bar]);
    const sheet = useMachine(createQueryBarSheet, root, config);
    return <AddFilterWalk {...native} sheet={sheet} />;
  }
  const { container } = render(
    <DataViews provider={provider}>
      <Walk />
    </DataViews>,
  );
  const root = container.querySelector(".data-views-query-bar-add-filter-walk");
  if (root === null) throw new Error("the walk has no root");
  return { provider, root };
};

const choose = (...names: readonly RegExp[]): void => {
  fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
  for (const name of names) {
    fireEvent.click(screen.getByRole("option", { name }));
  }
};

describe("AddFilterWalk", () => {
  it("takes a caller's native props on its one root, closed and open", () => {
    const { root } = mount({ id: "walk", className: "extra" });
    expect(root).toHaveClass("ds", "extra");
    expect(root).toHaveAttribute("id", "walk");
    expect(root).not.toHaveClass("open");
    choose();
    expect(root).toBeInTheDocument();
    expect(root).toHaveClass("ds", "open", "extra");
  });

  it("prevents the default of the keys it takes, and of no other", () => {
    mount();
    choose();
    const [first] = screen.getAllByRole("option");
    if (first === undefined) throw new Error("the step has no option");
    expect(fireEvent.keyDown(first, { key: "ArrowDown" })).toBe(false);
    expect(fireEvent.keyDown(first, { key: "Tab" })).toBe(true);
    // Enter on Back is the button's own.
    const back = screen.getByRole("button", { name: "Back" });
    expect(fireEvent.keyDown(back, { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(back, { key: "Escape" })).toBe(false);
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("lets a caller hear a key first, and keep it", () => {
    const onKeyDown = vi.fn((event) => event.preventDefault());
    mount({ onKeyDown });
    choose();
    const listbox = screen.getByRole("listbox");
    fireEvent(listbox, createEvent.keyDown(listbox, { key: "Escape" }));
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("describes a typed value by its format, then by its fault too", () => {
    mount();
    choose(/^cores/, /^at least/);
    const input = screen.getByRole("textbox", { name: "Value for cores" });
    expect(input).toHaveAccessibleDescription("Number");
    expect(input).not.toHaveAttribute("aria-invalid");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(
      "Number Enter a value to apply this restriction.",
    );
    fireEvent.change(input, { target: { value: "4" } });
    expect(input).toHaveValue("4");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("describes a list of values by its fault", () => {
    mount();
    choose(/^status/, /^is any of/);
    const listbox = screen.getByRole("listbox");
    expect(listbox).not.toHaveAttribute("aria-describedby");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(listbox).toHaveAccessibleDescription(
      "Enter a value to apply this restriction.",
    );
  });
});
