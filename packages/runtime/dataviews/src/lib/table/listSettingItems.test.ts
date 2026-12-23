import { describe, expect, it } from "vitest";
import { resolveMessages } from "../messages/index.js";
import listSettingItems from "./listSettingItems.js";

const messages = resolveMessages();
const STATUS = {
  id: "status",
  hidden: false,
  hideable: true,
  changes: { hide: true, show: false, "move-left": false, "move-right": true },
  isWaiting: false,
  messages,
};

/** Each item as a menu draws it. */
const draw = (config: Parameters<typeof listSettingItems>[0]) =>
  listSettingItems(config).map(({ id, change, write, disabled }) => [
    id,
    change,
    write("Status"),
    disabled,
  ]);

describe("listSettingItems", () => {
  it("lists the hiding, then the moves, each naming the column", () => {
    expect(draw(STATUS)).toEqual([
      ["hide:status", "hide", messages.hideNamedColumn("Status"), false],
      [
        "move-left:status",
        "move-left",
        messages.moveNamedColumnLeft("Status"),
        true,
      ],
      [
        "move-right:status",
        "move-right",
        messages.moveNamedColumnRight("Status"),
        false,
      ],
    ]);
  });

  it("offers a hidden column to be shown", () => {
    const changes = { ...STATUS.changes, hide: false, show: true };
    expect(draw({ ...STATUS, hidden: true, changes }).at(0)).toEqual([
      "show:status",
      "show",
      messages.showNamedColumn("Status"),
      false,
    ]);
  });

  it("says why a column never hides where its hiding would be", () => {
    const changes = { ...STATUS.changes, hide: false };
    const kept = { ...STATUS, hideable: false, changes };
    expect(draw(kept).at(0)).toEqual([
      "hide:status",
      "hide",
      messages.columnAlwaysShown("Status"),
      false,
    ]);
    expect(listSettingItems(kept).map(({ kind }) => kind)).toEqual([
      "always-shown",
      "change",
      "change",
    ]);
    // One that may be hidden, but is the last shown, cannot be chosen.
    expect(
      draw({ ...kept, hideable: true })
        .at(0)
        ?.at(-1),
    ).toBe(true);
  });

  it("disables every item while no column can change yet", () => {
    const items = draw({ ...STATUS, hideable: false, isWaiting: true });
    expect(items.every((item) => item.at(-1))).toBe(true);
  });
});
