/**
 * The connected action bar: it reads the root's selection, shows only while
 * something is selected, and clears it.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  createMachineProvider,
  type MachineProvider,
} from "../../../../../../../testing/index.js";
import * as entry from "../../../../../../index.js";
import DataViews from "../../../Provider.js";
import ActionBar from "./ActionBar.js";
import type { DataViewsActionBarProps } from "./types.js";

/** A provider whose source answers every request at once with no rows. */
const makeProvider = (): MachineProvider =>
  createMachineProvider({ rows: [] }).provider;

const mount = (
  provider: MachineProvider,
  props: DataViewsActionBarProps = {},
) =>
  render(
    <DataViews provider={provider}>
      <ActionBar {...props} />
    </DataViews>,
  );

const select = (provider: MachineProvider, ids: string[]): void => {
  act(() => {
    provider.store.visit.selection.add(ids);
  });
};

const getBar = () => screen.getByRole("group", { name: "Selection actions" });

describe("DataViews.ActionBar", () => {
  it("is reachable as the composition's ActionBar part", () => {
    expect(DataViews.ActionBar).toBe(ActionBar);
  });

  it.fails("is exported from the package by name", () => {
    expect(Reflect.get(entry, "DataViewsActionBar")).toBe(ActionBar);
  });

  it("fails clearly outside a DataViews root", () => {
    expect(() => render(<ActionBar />)).toThrow(
      "DataViews.ActionBar must be used inside a DataViews root",
    );
  });

  it.fails("fails clearly outside a DataViews root, named as it is imported", () => {
    expect(() => render(<ActionBar />)).toThrow(
      "DataViewsActionBar must be used inside a DataViews root",
    );
  });

  it("is absent while nothing is selected", () => {
    const provider = makeProvider();
    const { container } = mount(provider);
    // Nothing of the bar: the root's announcer region, empty, is the root's.
    expect(container.querySelector(".ds.data-table-action-bar")).toBeNull();
    select(provider, ["m1"]);
    expect(getBar()).toBeInTheDocument();
  });

  it("counts the whole selection and names the deselect by it", () => {
    const provider = makeProvider();
    mount(provider);
    // Selected rows need not be on screen: the count is the selection's.
    select(provider, ["m1", "m9"]);
    expect(getBar()).toHaveTextContent("2 items selected");
    expect(
      screen.getByRole("button", { name: "Deselect 2 items" }),
    ).toBeInTheDocument();
    act(() => {
      provider.store.visit.selection.remove(["m9"]);
    });
    expect(getBar()).toHaveTextContent("1 item selected");
    expect(
      screen.getByRole("button", { name: "Deselect 1 item" }),
    ).toBeInTheDocument();
  });

  it("draws the deselect as an icon button", () => {
    const provider = makeProvider();
    mount(provider);
    select(provider, ["m1"]);
    expect(screen.getByRole("button", { name: "Deselect 1 item" })).toHaveClass(
      "ds",
      "button",
      "tertiary",
      "icon-button",
      "deselect",
    );
  });

  it("clears the selection, and leaves", () => {
    const provider = makeProvider();
    mount(provider);
    select(provider, ["m1", "m2"]);
    fireEvent.click(screen.getByRole("button", { name: "Deselect 2 items" }));
    expect(provider.store.visit.state.get().selection.ids.size).toBe(0);
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("places the caller's actions between the indicator and the deselect", () => {
    const provider = makeProvider();
    mount(provider, {
      children: (
        <button type="button" className="export">
          Export
        </button>
      ),
    });
    select(provider, ["m1"]);
    const [indicator, action, deselect] = getBar().children;
    expect(indicator).toBe(within(getBar()).getByRole("status"));
    expect(action).toBe(screen.getByRole("button", { name: "Export" }));
    // The deselect sits in the area its Tooltip wraps around it.
    expect(deselect).toContainElement(
      screen.getByRole("button", { name: "Deselect 1 item" }),
    );
  });

  it("takes a caller's indicator, or none", () => {
    const provider = makeProvider();
    const { rerender } = mount(provider, {
      indicator: <button type="button">Review selection</button>,
    });
    select(provider, ["m1"]);
    expect(
      screen.getByRole("button", { name: "Review selection" }),
    ).toBeInTheDocument();
    expect(getBar()).not.toHaveTextContent("1 item selected");
    rerender(
      <DataViews provider={provider}>
        <ActionBar indicator={null} />
      </DataViews>,
    );
    expect(within(getBar()).queryByRole("status")).toBeNull();
  });

  it("sits on the contrasted surface, and passes native props through", () => {
    const provider = makeProvider();
    mount(provider, {
      label: "Machine actions",
      className: "footer",
      id: "machine-actions",
    });
    select(provider, ["m1"]);
    const group = screen.getByRole("group", { name: "Machine actions" });
    expect(group).toHaveClass(
      "ds",
      "data-table-action-bar",
      "contrasted",
      "footer",
    );
    expect(group).toHaveAttribute("id", "machine-actions");
  });

  it("announces the count as a status", () => {
    const provider = makeProvider();
    mount(provider);
    select(provider, ["m1", "m2"]);
    expect(within(getBar()).getByRole("status")).toHaveTextContent(
      "2 items selected",
    );
  });

  it("returns focus to where it entered the bar from when the bar leaves", () => {
    const provider = makeProvider();
    render(
      <DataViews provider={provider}>
        <button type="button">Before</button>
        <ActionBar>
          <button type="button">Archive</button>
        </ActionBar>
      </DataViews>,
    );
    select(provider, ["m1"]);
    const before = screen.getByRole("button", { name: "Before" });
    before.focus();
    screen.getByRole("button", { name: "Archive" }).focus();
    // Moving within the bar keeps where the focus came from.
    const deselect = screen.getByRole("button", { name: "Deselect 1 item" });
    deselect.focus();
    fireEvent.click(deselect);
    expect(before).toHaveFocus();
  });

  it("has nowhere to return focus that entered from the document", () => {
    const provider = makeProvider();
    mount(provider);
    select(provider, ["m1"]);
    const deselect = screen.getByRole("button", { name: "Deselect 1 item" });
    deselect.focus();
    deselect.blur();
    deselect.focus();
    fireEvent.click(deselect);
    expect(document.body).toHaveFocus();
  });

  it("leaves focus alone once it has left the bar", () => {
    const provider = makeProvider();
    render(
      <DataViews provider={provider}>
        <button type="button">Before</button>
        <button type="button">Elsewhere</button>
        <ActionBar />
      </DataViews>,
    );
    select(provider, ["m1"]);
    screen.getByRole("button", { name: "Before" }).focus();
    screen.getByRole("button", { name: "Deselect 1 item" }).focus();
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    act(() => {
      provider.store.visit.selection.clear();
    });
    expect(elsewhere).toHaveFocus();
  });

  it("calls the caller's focus handlers beside its own", () => {
    const provider = makeProvider();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(
      <DataViews provider={provider}>
        <button type="button">Before</button>
        <ActionBar onFocus={onFocus} onBlur={onBlur}>
          <button type="button">Export</button>
        </ActionBar>
      </DataViews>,
    );
    select(provider, ["m1"]);
    const before = screen.getByRole("button", { name: "Before" });
    before.focus();
    screen.getByRole("button", { name: "Export" }).focus();
    const deselect = screen.getByRole("button", { name: "Deselect 1 item" });
    deselect.focus();
    expect(onFocus).toHaveBeenCalledWith(
      expect.objectContaining({ type: "focus" }),
    );
    expect(onBlur).toHaveBeenCalledTimes(1);
    // Its own handler still ran: the focus still goes back.
    fireEvent.click(deselect);
    expect(before).toHaveFocus();
  });

  it("returns no focus once it has left for the document", () => {
    const provider = makeProvider();
    render(
      <DataViews provider={provider}>
        <button type="button">Before</button>
        <ActionBar />
      </DataViews>,
    );
    select(provider, ["m1"]);
    const before = screen.getByRole("button", { name: "Before" });
    before.focus();
    const deselect = screen.getByRole("button", { name: "Deselect 1 item" });
    deselect.focus();
    deselect.blur();
    act(() => {
      provider.store.visit.selection.clear();
    });
    expect(before).not.toHaveFocus();
  });

  it("forgets where focus came from once it next enters from the document", () => {
    const provider = makeProvider();
    render(
      <DataViews provider={provider}>
        <button type="button">Before</button>
        <ActionBar />
      </DataViews>,
    );
    select(provider, ["m1"]);
    const before = screen.getByRole("button", { name: "Before" });
    before.focus();
    screen.getByRole("button", { name: "Deselect 1 item" }).focus();
    fireEvent.click(screen.getByRole("button", { name: "Deselect 1 item" }));
    expect(before).toHaveFocus();
    select(provider, ["m2"]);
    // Focus enters again from the document: the earlier origin is not reused.
    before.blur();
    screen.getByRole("button", { name: "Deselect 1 item" }).focus();
    act(() => {
      provider.store.visit.selection.clear();
    });
    expect(document.body).toHaveFocus();
  });

  it("merges the caller's ref with the one it holds, in both forms", () => {
    const provider = makeProvider();
    const held = createRef<HTMLFieldSetElement>();
    const view = mount(provider, { ref: held });
    select(provider, ["m1"]);
    expect(held.current).toBe(getBar());
    view.unmount();
    // A ref object is cleared on detach, and the bar still has its own root
    // to hand the focus back from.
    expect(held.current).toBe(null);

    const seen: (HTMLFieldSetElement | null)[] = [];
    const second = makeProvider();
    const callback = mount(second, {
      ref: (node) => {
        seen.push(node);
      },
    });
    select(second, ["m1"]);
    expect(seen).toEqual([getBar()]);
    callback.unmount();
    expect(seen.at(1)).toBe(null);

    // A callback returning its own cleanup gets that called instead.
    const cleanup = vi.fn();
    const third = makeProvider();
    const returning = mount(third, { ref: () => cleanup });
    select(third, ["m1"]);
    expect(cleanup).not.toHaveBeenCalled();
    returning.unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("follows the selection under StrictMode", () => {
    const provider = makeProvider();
    render(
      <StrictMode>
        <DataViews provider={provider}>
          <ActionBar />
        </DataViews>
      </StrictMode>,
    );
    select(provider, ["m1", "m2", "m3"]);
    expect(getBar()).toHaveTextContent("3 items selected");
  });
});
