/**
 * The table's tab index: predicted from the links the table draws before
 * the layout effect, then read from the committed markup on each change.
 */

import { assertInvariant } from "@canonical/dataviews-core/bindings";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import useTabStop from "./useTabStop.js";

/** A committed table with one header row and one empty cell. */
const drawTable = () => {
  const table = document.createElement("table");
  table.innerHTML =
    "<thead><tr><th>Name</th></tr></thead><tbody><tr><td></td></tr></tbody>";
  document.body.append(table);
  const cell = assertInvariant(table.querySelector("td"), "a drawn cell");
  const headerRow = { current: table.querySelector("tr") };
  return { table, cell, headerRow };
};

/** The hook over a fresh table, with each render's tab index in order. */
const mount = ({ hasLinks = false }: { readonly hasLinks?: boolean } = {}) => {
  const drawn = drawTable();
  const renders: number[] = [];
  const hook = renderHook(() => {
    const tabIndex = useTabStop(drawn.headerRow, hasLinks);
    renders.push(tabIndex);
    return tabIndex;
  });
  return { ...drawn, hook, renders };
};

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe("useTabStop", () => {
  it("follows the links the table draws before the layout effect", () => {
    expect(mount({ hasLinks: true }).renders.at(0)).toBe(-1);
    expect(mount().renders.at(0)).toBe(0);
  });

  it("measures the committed table after the layout effect", () => {
    const { hook, renders } = mount({ hasLinks: true });
    expect(renders.at(0)).toBe(-1);
    expect(hook.result.current).toBe(0);
  });

  it("flips when a child that takes focus is added or removed", async () => {
    const { cell, hook } = mount();
    const button = document.createElement("button");
    act(() => cell.append(button));
    await waitFor(() => expect(hook.result.current).toBe(-1));
    act(() => button.remove());
    await waitFor(() => expect(hook.result.current).toBe(0));
  });

  it("flips when a watched attribute changes", async () => {
    const { cell, hook } = mount();
    await act(async () => {
      cell.innerHTML = "<a>Open</a>";
    });
    expect(hook.result.current).toBe(0);
    const link = assertInvariant(cell.querySelector("a"), "the drawn link");
    act(() => link.setAttribute("href", "?page=2"));
    await waitFor(() => expect(hook.result.current).toBe(-1));
    act(() => link.setAttribute("tabindex", "-1"));
    await waitFor(() => expect(hook.result.current).toBe(0));
  });

  it("judges a table in a hidden wrapper within the table", () => {
    const { table, headerRow } = drawTable();
    const wrapper = document.createElement("div");
    wrapper.hidden = true;
    wrapper.append(table);
    document.body.append(wrapper);
    table.querySelector("th")?.append(document.createElement("button"));
    const hook = renderHook(() => useTabStop(headerRow, false));
    expect(hook.result.current).toBe(-1);
    act(() => wrapper.removeAttribute("hidden"));
    expect(hook.result.current).toBe(-1);
  });

  it("disconnects its observer on unmount", () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
    const { hook } = mount();
    expect(disconnect).not.toHaveBeenCalled();
    hook.unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
