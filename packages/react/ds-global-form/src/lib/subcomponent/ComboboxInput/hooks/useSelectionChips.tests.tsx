import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComboboxInput } from "../ComboboxInput.js";

const press = (key: string) =>
  fireEvent.keyDown(document.activeElement as Element, { key });

const readFocusedName = () =>
  document.activeElement?.getAttribute("aria-label");

describe("useSelectionChips", () => {
  it.each([
    { dir: "ltr", back: "ArrowLeft", forward: "ArrowRight" },
    { dir: "rtl", back: "ArrowRight", forward: "ArrowLeft" },
  ])(
    "goes among the chips in reading order: $dir",
    ({ dir, back, forward }) => {
      render(
        <div dir={dir}>
          <ComboboxInput
            aria-label="Fruits"
            multiple
            options={[
              { value: "apple", label: "Apple" },
              { value: "banana", label: "Banana" },
            ]}
            defaultValue={["apple", "banana"]}
          />
        </div>,
      );
      act(() => screen.getByRole("combobox").focus());
      press(forward);
      expect(readFocusedName()).toBe("Fruits");
      press(back);
      expect(readFocusedName()).toBe("Remove Banana");
      press(back);
      expect(readFocusedName()).toBe("Remove Apple");
      press(forward);
      expect(readFocusedName()).toBe("Remove Banana");
      press(forward);
      expect(readFocusedName()).toBe("Fruits");
    },
  );

  it.each([
    ["Backspace", "Remove Apple"],
    ["Delete", "Remove Cherry"],
  ])("%s on a chip removes it and goes to %s", (key, next) => {
    render(
      <ComboboxInput
        aria-label="Fruits"
        multiple
        options={[
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
          { value: "date", label: "Date" },
        ]}
        defaultValue={["apple", "banana", "cherry", "date"]}
      />,
    );
    act(() => screen.getByRole("button", { name: "Remove Banana" }).focus());
    press(key);
    expect(screen.queryByRole("button", { name: "Remove Banana" })).toBeNull();
    expect(readFocusedName()).toBe(next);
  });
});
