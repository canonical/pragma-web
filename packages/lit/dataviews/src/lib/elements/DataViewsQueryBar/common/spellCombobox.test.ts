import { describe, expect, it, vi } from "vitest";
import spellCombobox, { spellListIds } from "./spellCombobox.js";

const spell = (isOpen: boolean, holdsStop: boolean) => {
  const onHighlight = vi.fn();
  return {
    onHighlight,
    combobox: spellCombobox({
      prefix: "input",
      isOpen,
      holdsStop,
      highlighted: "status is",
      hasFooter: true,
      onHighlight,
    }),
  };
};

describe("spellCombobox", () => {
  it("lets the entry that holds the stop control the list while it shows", () => {
    const { combobox, onHighlight } = spell(true, true);
    const ids = spellListIds("input");

    combobox.onClick();

    expect(combobox).toMatchObject({
      expanded: true,
      controls: ids.listbox,
      activeDescendant: "input-option-status%20is",
      describedBy: ids.footer,
      anchorName: ids.anchor,
    });
    expect(onHighlight).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it("reads any other entry, and every one while the list is closed, as collapsed", () => {
    for (const { combobox, onHighlight } of [
      spell(true, false),
      spell(false, true),
    ]) {
      combobox.onClick();

      expect(combobox).toMatchObject({
        expanded: false,
        controls: undefined,
        activeDescendant: undefined,
        describedBy: undefined,
        anchorName: undefined,
      });
      expect(onHighlight).not.toHaveBeenCalled();
    }
  });
});
