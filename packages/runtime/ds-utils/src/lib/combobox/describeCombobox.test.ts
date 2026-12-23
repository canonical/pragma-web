import { describe, expect, it } from "vitest";
import { CLOSED_COMBOBOX } from "./constants.js";
import describeCombobox from "./describeCombobox.js";

const options = [{ id: "a" }, { id: "b" }, { id: "c", disabled: true }];

describe("describeCombobox", () => {
  describe("the text field", () => {
    it("names no list and no option while the list is closed", () => {
      expect(describeCombobox(CLOSED_COMBOBOX, { options }, "l").input).toEqual(
        {
          role: "combobox",
          "aria-autocomplete": "list",
          "aria-expanded": false,
          "aria-controls": undefined,
          "aria-activedescendant": undefined,
        },
      );
    });

    it("names the list and the active option while options show", () => {
      const state = { isOpen: true, activeId: "b" };
      expect(describeCombobox(state, { options }, "l").input).toEqual({
        role: "combobox",
        "aria-autocomplete": "list",
        "aria-expanded": true,
        "aria-controls": "l",
        "aria-activedescendant": "l-b",
      });
    });

    it("reads as collapsed while an open list has no options", () => {
      const state = { isOpen: true, activeId: "b" };
      const { input } = describeCombobox(state, { options: [] }, "l");
      expect(input["aria-expanded"]).toBe(false);
      expect(input["aria-controls"]).toBeUndefined();
      expect(input["aria-activedescendant"]).toBeUndefined();
    });

    it.each(["c", "gone"])("never names %s, disabled or gone", (activeId) => {
      const { input } = describeCombobox(
        { isOpen: true, activeId },
        { options },
        "l",
      );
      expect(input["aria-activedescendant"]).toBeUndefined();
    });
  });

  describe("the list", () => {
    it.each([
      [undefined, undefined],
      [false, undefined],
      [true, true],
    ])("with isMultiple %s, reads as multiselectable: %s", (isMultiple, is) => {
      expect(
        describeCombobox(CLOSED_COMBOBOX, { options, isMultiple }, "l").list,
      ).toEqual({ id: "l", role: "listbox", "aria-multiselectable": is });
    });
  });

  describe("an option", () => {
    const state = { isOpen: true, activeId: "a" };
    const readSelected = (
      list: Omit<Parameters<typeof describeCombobox>[1], "options">,
    ) => {
      const { readOption } = describeCombobox(state, { options, ...list }, "l");
      return options
        .filter((option) => readOption(option)["aria-selected"])
        .map(({ id }) => id);
    };

    it.each([
      ["the active one", {}, ["a"]],
      ["the selected ones", { selected: new Set(["b"]) }, ["b"]],
      ["none of several", { isMultiple: true }, []],
      [
        "the selected ones of several",
        { isMultiple: true, selected: new Set(["b", "c"]) },
        ["b", "c"],
      ],
    ])("reads as selected: %s", (_, list, expected) => {
      expect(readSelected(list)).toEqual(expected);
    });

    it("reads as selected only when named, for an action", () => {
      const fold = { id: "a", isAction: true };
      const readFold = (selected?: ReadonlySet<string>) =>
        describeCombobox(state, { options: [fold], selected }, "l").readOption(
          fold,
        )["aria-selected"];
      expect(readFold()).toBe(false);
      expect(readFold(new Set(["a"]))).toBe(true);
    });

    it("reads as disabled", () => {
      const { readOption } = describeCombobox(state, { options }, "l");
      expect(options.map((o) => readOption(o)["aria-disabled"])).toEqual([
        undefined,
        undefined,
        true,
      ]);
    });

    it("has an element id without spaces, whatever its own", () => {
      const option = { id: "New York" };
      const { input, readOption } = describeCombobox(
        { isOpen: true, activeId: option.id },
        { options: [option] },
        "l",
      );
      expect(readOption(option).id).toBe("l-New%20York");
      expect(input["aria-activedescendant"]).toBe("l-New%20York");
    });
  });
});
