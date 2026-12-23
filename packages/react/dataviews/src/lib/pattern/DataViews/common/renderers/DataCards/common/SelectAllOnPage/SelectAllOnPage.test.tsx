import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFakeChannel } from "../../../../../../../../../testing/index.js";
import SelectAllOnPage from "./SelectAllOnPage.js";

/** The control over a page of two identities, with the collection's selection. */
const renderControl = (ids: readonly string[] = ["m-1", "m-2"]) => {
  const { provider } = createMachineProvider();
  const channel = createFakeChannel<readonly string[]>(ids);
  const view = render(
    <SelectAllOnPage visit={provider.store.visit} ids={channel} />,
  );
  return { provider, channel, view };
};

/** The control's checkbox, named for its scope. */
const readCheckbox = (): HTMLInputElement =>
  screen.getByRole<HTMLInputElement>("checkbox", {
    name: "Select all displayed items",
  });

describe("SelectAllOnPage", () => {
  it("selects the page's identities, keeping a selection made elsewhere", () => {
    const { provider } = renderControl();
    act(() => {
      provider.store.visit.selection.add(["elsewhere"]);
    });
    fireEvent.click(readCheckbox());
    expect([...provider.store.visit.state.get().selection.ids].sort()).toEqual([
      "elsewhere",
      "m-1",
      "m-2",
    ]);
    expect(readCheckbox().checked).toBe(true);
  });

  it("clears the page's identities once every one is selected", () => {
    const { provider } = renderControl();
    act(() => {
      provider.store.visit.selection.add(["m-1", "m-2", "elsewhere"]);
    });
    expect(readCheckbox().checked).toBe(true);
    fireEvent.click(readCheckbox());
    expect([...provider.store.visit.state.get().selection.ids]).toEqual([
      "elsewhere",
    ]);
  });

  it("shows part of the page as mixed, and an empty page as neither", () => {
    const { provider } = renderControl();
    act(() => {
      provider.store.visit.selection.add(["m-1"]);
    });
    expect(readCheckbox().checked).toBe(false);
    expect(readCheckbox().indeterminate).toBe(true);
    const empty = renderControl([]);
    act(() => {
      empty.provider.store.visit.selection.add(["elsewhere"]);
    });
    const boxes = screen.getAllByRole<HTMLInputElement>("checkbox", {
      name: "Select all displayed items",
    });
    expect(boxes.at(1)?.checked).toBe(false);
    expect(boxes.at(1)?.indeterminate).toBe(false);
  });

  it("follows the identities its channel publishes", () => {
    const { provider, channel } = renderControl();
    act(() => {
      provider.store.visit.selection.add(["m-1", "m-2"]);
    });
    expect(readCheckbox().checked).toBe(true);
    // A page turn: another identity nobody selected joins the scope.
    act(() => {
      channel.set(["m-1", "m-2", "m-3"]);
    });
    expect(readCheckbox().checked).toBe(false);
    expect(readCheckbox().indeterminate).toBe(true);
  });

  it("passes native props to its root", () => {
    const { provider } = createMachineProvider();
    const { container } = render(
      <SelectAllOnPage
        visit={provider.store.visit}
        ids={createFakeChannel<readonly string[]>([])}
        id="probe"
      />,
    );
    expect(container.firstElementChild).toHaveAttribute("id", "probe");
  });
});
