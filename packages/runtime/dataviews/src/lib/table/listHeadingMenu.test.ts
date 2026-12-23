import { describe, expect, it } from "vitest";
import { resolveMessages } from "../messages/index.js";
import listHeadingMenu from "./listHeadingMenu.js";

const messages = resolveMessages();
const NOTHING = {
  hide: false,
  show: false,
  "move-left": false,
  "move-right": false,
};
const SIZE = {
  id: "size",
  field: "cores",
  sortable: true,
  isStated: false,
  hideable: true,
  changes: { ...NOTHING, hide: true, "move-right": true },
  isWaiting: false,
  messages,
};

describe("listHeadingMenu", () => {
  it("lists the sort, then whether the column shows and its place", () => {
    const place = { kind: "place", column: "size", field: "cores" };
    expect(listHeadingMenu(SIZE)).toEqual({
      sort: [
        {
          id: "asc",
          label: messages.sortAscending,
          disabled: false,
          change: { ...place, direction: "asc" },
        },
        {
          id: "desc",
          label: messages.sortDescending,
          disabled: false,
          change: { ...place, direction: "desc" },
        },
      ],
      column: [
        {
          id: "hide",
          label: messages.hideColumn,
          disabled: false,
          change: "hide",
        },
        {
          id: "move-left",
          label: messages.moveColumnLeft,
          disabled: true,
          change: "move-left",
        },
        {
          id: "move-right",
          label: messages.moveColumnRight,
          disabled: false,
          change: "move-right",
        },
      ],
    });
  });

  it("removes a sort only where the reader's ordering names the field", () => {
    expect(listHeadingMenu({ ...SIZE, isStated: true })?.sort.at(-1)).toEqual({
      id: "remove",
      label: messages.removeFromSort,
      disabled: false,
      change: { kind: "remove", column: "size", field: "cores" },
    });
    const unsorted = { ...SIZE, isStated: true, sortable: false };
    expect(listHeadingMenu(unsorted)?.sort).toEqual([]);
  });

  it("offers no hiding for a column that may not be hidden", () => {
    const menu = listHeadingMenu({ ...SIZE, hideable: false });
    expect(menu?.column.map(({ id }) => id)).toEqual([
      "move-left",
      "move-right",
    ]);
  });

  it("waits with every change of the column, not with its sort", () => {
    const menu = listHeadingMenu({ ...SIZE, isWaiting: true });
    expect(menu?.column.every(({ disabled }) => disabled)).toBe(true);
    expect(menu?.sort.some(({ disabled }) => disabled)).toBe(false);
  });

  it.each(["hide", "move-left", "move-right"] as const)(
    "is there for %s alone, and not where nothing would do anything",
    (change) => {
      const unsorted = { ...SIZE, sortable: false, changes: NOTHING };
      expect(listHeadingMenu(unsorted)).toBeNull();
      expect(
        listHeadingMenu({
          ...unsorted,
          changes: { ...NOTHING, [change]: true },
        }),
      ).not.toBeNull();
    },
  );
});
