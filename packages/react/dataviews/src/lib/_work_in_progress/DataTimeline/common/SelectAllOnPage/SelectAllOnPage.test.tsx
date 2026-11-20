import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import createActivityProvider from "../../../../../../testing/createActivityProvider.js";
import createFakeChannel from "../../../../../../testing/createFakeChannel.js";
import { SelectAllOnPage } from "./index.js";

const renderAll = () => {
  const { provider } = createActivityProvider();
  const ids = createFakeChannel(["a-1", "a-2"]);
  render(<SelectAllOnPage selection={provider.selection} ids={ids} />);
  return {
    provider,
    box: screen.getByRole("checkbox", {
      name: "Select all displayed rows",
    }) as HTMLInputElement,
  };
};

describe("SelectAllOnPage", () => {
  it("is mixed while only some of the page is selected", () => {
    const { provider, box } = renderAll();
    act(() => {
      provider.selection.toggle("a-1");
    });
    expect(box.checked).toBe(false);
    expect(box.indeterminate).toBe(true);
  });

  it("checks every displayed identity at once, and clears them again", () => {
    const { provider, box } = renderAll();
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    expect([...provider.selection.state.get().ids]).toEqual(["a-1", "a-2"]);
    fireEvent.click(box);
    expect(box.checked).toBe(false);
    expect(provider.selection.state.get().ids.size).toBe(0);
  });

  it("leaves a selection made elsewhere in the collection alone", () => {
    const { provider, box } = renderAll();
    act(() => {
      provider.selection.toggle("a-9");
    });
    fireEvent.click(box);
    expect([...provider.selection.state.get().ids].sort()).toEqual([
      "a-1",
      "a-2",
      "a-9",
    ]);
  });
});
