import { describe, expect, it } from "vitest";
import { CLOSED_COMBOBOX } from "./constants.js";
import reduceCombobox from "./reduceCombobox.js";
import type {
  ComboboxEvent,
  ComboboxList,
  ComboboxState,
  ListOption,
} from "./types.js";

type Press = Extract<ComboboxEvent, { type: "press" }>["press"];

/** A press of a key, with the members of a platform keyboard event. */
const press = (key: string, members: Partial<Press> = {}): ComboboxEvent => ({
  type: "press",
  press: {
    key,
    keyCode: 0,
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    isComposing: false,
    ...members,
  },
});

/** Options whose ids are their places, those named being disabled. */
const createOptions = (
  length: number,
  disabled: readonly number[] = [],
): ListOption[] =>
  Array.from({ length }, (_, index) => ({
    id: `${index}`,
    disabled: disabled.includes(index),
  }));

const openOn = (activeId: string | null): ComboboxState => ({
  isOpen: true,
  activeId,
});

const LENGTHS = [0, 1, 9, 10, 11, 25];
const CARET_KEYS = ["ArrowLeft", "ArrowRight", "Home", "End"];
const LIST_KEYS = [
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Enter",
  "Escape",
];
const OTHER_KEYS = ["Tab", "a", " ", "Backspace", "Delete", "Shift", "F4"];

describe("reduceCombobox", () => {
  describe.each(LENGTHS)("a key, in a list of %i", (length) => {
    const list = { options: createOptions(length) };
    const first = length > 0 ? "0" : null;
    const last = length > 0 ? `${length - 1}` : null;

    it.each([
      ["ArrowDown", first],
      ["ArrowUp", last],
    ])("%s opens a closed list on option %s", (key, activeId) => {
      expect(reduceCombobox(CLOSED_COMBOBOX, press(key), list)).toEqual({
        state: openOn(activeId),
        chosenId: null,
        isTaken: true,
      });
    });

    it.each([
      ["ArrowDown", first],
      ["ArrowUp", last],
      ["PageDown", length > 0 ? `${Math.min(9, length - 1)}` : null],
      ["PageUp", length > 0 ? `${Math.max(length - 10, 0)}` : null],
    ])("%s enters an open list on option %s", (key, activeId) => {
      expect(reduceCombobox(openOn(null), press(key), list)).toEqual({
        state: openOn(activeId),
        chosenId: null,
        isTaken: true,
      });
    });

    it.each([
      ["ArrowDown", (at: number) => (at === length - 1 ? 0 : at + 1)],
      ["ArrowUp", (at: number) => (at === 0 ? length - 1 : at - 1)],
      ["PageDown", (at: number) => Math.min(at + 10, length - 1)],
      ["PageUp", (at: number) => Math.max(at - 10, 0)],
    ])("%s moves on from every option", (key, findNext) => {
      for (const [at, { id }] of list.options.entries()) {
        expect(reduceCombobox(openOn(id), press(key), list)).toEqual({
          state: openOn(`${findNext(at)}`),
          chosenId: null,
          isTaken: true,
        });
      }
    });

    it("Enter chooses each option once it is active, and closes the list", () => {
      for (const { id } of list.options) {
        expect(reduceCombobox(openOn(id), press("Enter"), list)).toEqual({
          state: CLOSED_COMBOBOX,
          chosenId: id,
          isTaken: true,
        });
      }
    });

    it("Enter is left alone with no option active", () => {
      const state = openOn(null);
      expect(reduceCombobox(state, press("Enter"), list)).toEqual({
        state,
        chosenId: null,
        isTaken: false,
      });
    });

    it.each([null, first])("Escape closes a list open on %s", (activeId) => {
      expect(reduceCombobox(openOn(activeId), press("Escape"), list)).toEqual({
        state: CLOSED_COMBOBOX,
        chosenId: null,
        isTaken: true,
      });
    });
  });

  describe("a key that is left to the browser", () => {
    const list = { options: createOptions(3) };

    it.each([
      "PageDown",
      "PageUp",
      "Enter",
      "Escape",
      ...CARET_KEYS,
      ...OTHER_KEYS,
    ])("%s does nothing to a closed list", (key) => {
      const step = reduceCombobox(CLOSED_COMBOBOX, press(key), list);
      expect(step).toEqual({
        state: CLOSED_COMBOBOX,
        chosenId: null,
        isTaken: false,
      });
      expect(step.state).toBe(CLOSED_COMBOBOX);
    });

    it.each(OTHER_KEYS)("%s does nothing to an open one", (key) => {
      const state = openOn("1");
      const step = reduceCombobox(state, press(key), list);
      expect(step.state).toBe(state);
      expect(step.isTaken).toBe(false);
    });

    it.each([
      ...CARET_KEYS.flatMap((key) => [
        [key, {}],
        [key, { shiftKey: true }],
        [key, { ctrlKey: true }],
        [key, { metaKey: true }],
        [key, { altKey: true }],
      ]),
      ["ArrowDown", { shiftKey: true }],
      ["ArrowUp", { shiftKey: true }],
      ["ArrowDown", { metaKey: true }],
      ["ArrowUp", { metaKey: true }],
    ] as [string, Partial<Press>][])(
      "%s with %o clears the active option",
      (key, modifiers) => {
        expect(
          reduceCombobox(openOn("1"), press(key, modifiers), list),
        ).toEqual({
          state: openOn(null),
          chosenId: null,
          isTaken: false,
        });
      },
    );

    it.each([
      ...LIST_KEYS.map((key) => [key, { ctrlKey: true }]),
      ...["PageDown", "PageUp", "Enter", "Escape"].flatMap((key) => [
        [key, { shiftKey: true }],
        [key, { metaKey: true }],
      ]),
    ] as [string, Partial<Press>][])(
      "%s with %o does nothing",
      (key, modifiers) => {
        for (const state of [CLOSED_COMBOBOX, openOn("1")]) {
          const step = reduceCombobox(state, press(key, modifiers), list);
          expect(step).toEqual({ state, chosenId: null, isTaken: false });
          expect(step.state).toBe(state);
        }
      },
    );

    it.each(
      [...LIST_KEYS, ...CARET_KEYS, ...OTHER_KEYS].flatMap((key) => [
        [key, { isComposing: true }],
        [key, { keyCode: 229 }],
      ]) as [string, Partial<Press>][],
    )("%s with %o belongs to the input method", (key, members) => {
      for (const state of [CLOSED_COMBOBOX, openOn("1")]) {
        const step = reduceCombobox(state, press(key, members), list);
        expect(step).toEqual({ state, chosenId: null, isTaken: false });
        expect(step.state).toBe(state);
      }
    });
  });

  describe("a key with Alt", () => {
    const list = { options: createOptions(3) };
    const alt = { altKey: true };

    it("Down opens a closed list with no option active", () => {
      expect(
        reduceCombobox(CLOSED_COMBOBOX, press("ArrowDown", alt), list),
      ).toEqual({ state: openOn(null), chosenId: null, isTaken: true });
    });

    it("Down changes nothing in an open one", () => {
      const state = openOn("1");
      const step = reduceCombobox(state, press("ArrowDown", alt), list);
      expect(step.state).toBe(state);
      expect(step.isTaken).toBe(true);
    });

    it("Up closes an open list, and is left alone on a closed one", () => {
      expect(reduceCombobox(openOn("1"), press("ArrowUp", alt), list)).toEqual({
        state: CLOSED_COMBOBOX,
        chosenId: null,
        isTaken: true,
      });
      expect(
        reduceCombobox(CLOSED_COMBOBOX, press("ArrowUp", alt), list).isTaken,
      ).toBe(false);
    });

    it.each(["Enter", "Escape", "PageDown", "PageUp"])(
      "%s is left alone",
      (key) => {
        const state = openOn("1");
        const step = reduceCombobox(state, press(key, alt), list);
        expect(step).toEqual({ state, chosenId: null, isTaken: false });
      },
    );
  });

  describe("disabled options", () => {
    it.each([
      ["first", [0], null, "ArrowDown", "1"],
      ["first", [0], "4", "ArrowDown", "1"],
      ["first", [0], "1", "ArrowUp", "4"],
      ["first", [0], "4", "PageUp", "1"],
      ["last", [4], null, "ArrowUp", "3"],
      ["last", [4], "3", "ArrowDown", "0"],
      ["last", [4], "0", "PageDown", "3"],
      ["middle", [1, 2], "0", "ArrowDown", "3"],
      ["middle", [1, 2], "3", "ArrowUp", "0"],
    ] as const)("passes over the %s, %o: from %s, %s leads to %s", (...row) => {
      const [, disabled, activeId, key, next] = row;
      const list = { options: createOptions(5, disabled) };
      expect(reduceCombobox(openOn(activeId), press(key), list).state).toEqual(
        openOn(next),
      );
    });

    it.each(["ArrowDown", "ArrowUp", "PageDown", "PageUp"])(
      "%s finds none where all are disabled",
      (key) => {
        const list = { options: createOptions(3, [0, 1, 2]) };
        const state = openOn(null);
        expect(reduceCombobox(state, press(key), list).state).toBe(state);
      },
    );

    it("cannot be pointed at or chosen", () => {
      const list = { options: createOptions(3, [1]) };
      const state = openOn("1");
      expect(
        reduceCombobox(openOn("0"), { type: "point", id: "1" }, list).state,
      ).toEqual(openOn(null));
      for (const event of [
        press("Enter"),
        { type: "choose", id: "1" } as const,
      ]) {
        const step = reduceCombobox(state, event, list);
        expect(step).toEqual({ state, chosenId: null, isTaken: false });
        expect(step.state).toBe(state);
      }
    });
  });

  describe("options that are actions", () => {
    /** Tell the options apart by letter: "a" is an action, "v" a value. */
    const createList = (kinds: string, isMultiple = false): ComboboxList => ({
      options: [...kinds].map((kind, index) => ({
        id: `${index}`,
        isAction: kind === "a",
      })),
      isMultiple,
    });

    it.each([
      ["aavva", null, "ArrowDown", "2"],
      ["aavva", null, "ArrowUp", "3"],
      ["aavva", null, "PageDown", "3"],
      ["aavva", null, "PageUp", "2"],
      ["aavva", "gone", "ArrowDown", "2"],
      ["aavva", "2", "ArrowUp", "1"],
      ["aavva", "3", "ArrowDown", "4"],
      ["aavva", "4", "ArrowDown", "0"],
      ["aaa", null, "ArrowDown", "0"],
      ["aaa", null, "ArrowUp", "2"],
    ])("in %s, from %s, %s leads to %s", (kinds, activeId, key, next) => {
      const list = createList(kinds);
      expect(reduceCombobox(openOn(activeId), press(key), list).state).toEqual(
        openOn(next),
      );
    });

    it.each([
      ["ArrowDown", "1"],
      ["ArrowUp", "2"],
    ])("%s opens a closed list past them", (key, next) => {
      const list = createList("avva");
      expect(reduceCombobox(CLOSED_COMBOBOX, press(key), list).state).toEqual(
        openOn(next),
      );
    });

    it.each([false, true])(
      "leave the list open once chosen, with isMultiple %s",
      (isMultiple) => {
        const list = createList("av", isMultiple);
        const step = { state: openOn("0"), chosenId: "0" };
        expect(reduceCombobox(openOn("0"), press("Enter"), list)).toEqual({
          ...step,
          isTaken: true,
        });
        expect(
          reduceCombobox(openOn(null), { type: "choose", id: "0" }, list),
        ).toEqual({ ...step, isTaken: false });
      },
    );
  });

  describe("options that change", () => {
    it("moves on from the place of an active option now disabled", () => {
      const list = { options: createOptions(9, [5]) };
      const readNext = (key: string) =>
        reduceCombobox(openOn("5"), press(key), list).state.activeId;
      expect(readNext("ArrowDown")).toBe("6");
      expect(readNext("ArrowUp")).toBe("4");
    });

    it("starts at an end when the active option has gone", () => {
      const list = { options: createOptions(3) };
      const readNext = (key: string) =>
        reduceCombobox(openOn("gone"), press(key), list).state.activeId;
      expect(readNext("ArrowDown")).toBe("0");
      expect(readNext("ArrowUp")).toBe("2");
      expect(reduceCombobox(openOn("gone"), press("Enter"), list)).toEqual({
        state: openOn("gone"),
        chosenId: null,
        isTaken: false,
      });
    });

    it("moves on from the active option when others arrive above it", () => {
      const options = [{ id: "new" }, { id: "newer" }, ...createOptions(3)];
      expect(
        reduceCombobox(openOn("0"), press("ArrowDown"), { options }).state,
      ).toEqual(openOn("1"));
    });
  });

  describe("several choices", () => {
    const list: ComboboxList = { options: createOptions(3), isMultiple: true };

    it("keeps the list open on the option Enter chooses", () => {
      const state = openOn("1");
      const step = reduceCombobox(state, press("Enter"), list);
      expect(step).toEqual({ state, chosenId: "1", isTaken: true });
      expect(step.state).toBe(state);
    });

    it("keeps the list open on the option clicked", () => {
      expect(
        reduceCombobox(openOn(null), { type: "choose", id: "2" }, list),
      ).toEqual({ state: openOn("2"), chosenId: "2", isTaken: false });
    });

    it("chooses an option already selected, for the caller to remove", () => {
      const selected = new Set(["1"]);
      expect(
        reduceCombobox(openOn("1"), press("Enter"), { ...list, selected })
          .chosenId,
      ).toBe("1");
    });
  });

  describe("an event that is no key", () => {
    const list = { options: createOptions(3) };

    it.each(["edit", "open"] as const)(
      "is open after %s, with no option active",
      (type) => {
        for (const state of [CLOSED_COMBOBOX, openOn("1")]) {
          expect(reduceCombobox(state, { type }, list).state).toEqual(
            openOn(null),
          );
        }
      },
    );

    it("points at an option, and at none", () => {
      expect(
        reduceCombobox(openOn(null), { type: "point", id: "1" }, list).state,
      ).toEqual(openOn("1"));
      expect(
        reduceCombobox(openOn("1"), { type: "point", id: null }, list).state,
      ).toEqual(openOn(null));
    });

    it("points at nothing in a closed list", () => {
      const event = { type: "point", id: "1" } as const;
      expect(reduceCombobox(CLOSED_COMBOBOX, event, list).state).toBe(
        CLOSED_COMBOBOX,
      );
    });

    it("chooses the option clicked, and closes the list", () => {
      expect(
        reduceCombobox(openOn("0"), { type: "choose", id: "2" }, list),
      ).toEqual({ state: CLOSED_COMBOBOX, chosenId: "2", isTaken: false });
    });

    it("closes", () => {
      expect(
        reduceCombobox(openOn("1"), { type: "close" }, list).state,
      ).toEqual(CLOSED_COMBOBOX);
    });

    it.each([
      [openOn(null), { type: "edit" }],
      [openOn(null), { type: "open" }],
      [openOn("1"), { type: "point", id: "1" }],
      [openOn(null), { type: "point", id: null }],
      [{ isOpen: false, activeId: null }, { type: "close" }],
    ] as [ComboboxState, ComboboxEvent][])(
      "returns the same state, %o, when %o changes nothing",
      (state, event) => {
        expect(reduceCombobox(state, event, list).state).toBe(state);
      },
    );
  });
});
