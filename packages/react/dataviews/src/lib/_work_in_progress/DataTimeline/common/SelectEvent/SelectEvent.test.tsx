import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import createActivityProvider from "../../../../../../testing/createActivityProvider.js";
import { SelectEvent } from "./index.js";

describe("SelectEvent", () => {
  it("is unchecked until the record joins the selection, and toggles it", () => {
    const { provider } = createActivityProvider();
    render(
      <SelectEvent
        selection={provider.selection}
        rowId="a-1"
        name="Jane Doe"
      />,
    );
    const box = screen.getByRole("checkbox", { name: "Select Jane Doe" });
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    expect(box).toBeChecked();
    expect(provider.selection.state.get().ids.has("a-1")).toBe(true);
    fireEvent.click(box);
    expect(box).not.toBeChecked();
  });
});
