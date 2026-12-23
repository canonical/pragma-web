import { installPopoverStandIn } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { openMenuFrom } from "../../../../../../../../../testing/index.js";
import HeaderMenu from "./HeaderMenu.js";
import type { HeaderMenuProps } from "./types.js";

const PLACE = { kind: "place", column: "state", field: "status" } as const;
const REMOVAL = { kind: "remove", column: "state", field: "status" } as const;

/** The sort of a column, as the core lists it. */
const SORT: HeaderMenuProps["menu"]["sort"] = [
  {
    id: "asc",
    label: "Sort ascending",
    disabled: false,
    change: { ...PLACE, direction: "asc" },
  },
  {
    id: "desc",
    label: "Sort descending",
    disabled: false,
    change: { ...PLACE, direction: "desc" },
  },
];

/** The same, of a column the reader's ordering names. */
const STATED: HeaderMenuProps["menu"]["sort"] = [
  ...SORT,
  { id: "remove", label: "Remove from sort", disabled: false, change: REMOVAL },
];

/** Every change of a column in the middle of a table, but those refused. */
const listChanges = (
  ...refused: readonly string[]
): HeaderMenuProps["menu"]["column"] =>
  (
    [
      ["hide", "Hide column"],
      ["move-left", "Move column left"],
      ["move-right", "Move column right"],
    ] as const
  ).map(([change, label]) => ({
    id: change,
    label,
    disabled: refused.includes(change),
    change,
  }));

const mount = ({
  header = "Status",
  sort = SORT,
  column = listChanges(),
  columnsReason = null,
}: {
  readonly header?: ReactNode;
  readonly sort?: HeaderMenuProps["menu"]["sort"];
  readonly column?: HeaderMenuProps["menu"]["column"];
  readonly columnsReason?: string | null;
} = {}) => {
  const onSort = vi.fn();
  const onChangeColumn = vi.fn();
  render(
    <HeaderMenu
      columnId="state"
      header={header}
      menu={{ sort, column }}
      columnsReason={columnsReason}
      onSort={onSort}
      onChangeColumn={onChangeColumn}
    />,
  );
  return { onSort, onChangeColumn };
};

const findTrigger = (): HTMLElement =>
  screen.getByRole("button", { name: "Column options for Status" });

/** Open the menu from its button, and wait for focus to move into it. */
const openMenu = (): Promise<HTMLElement> => openMenuFrom(findTrigger());

/** The items of the open menu, as they read. */
const listItemNames = (): readonly (string | null)[] =>
  screen.getAllByRole("menuitem").map((item) => item.textContent);

describe("HeaderMenu", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => {
    uninstall();
  });

  it("holds a closed menu behind its button, named for the column", () => {
    mount();
    expect(findTrigger()).toHaveAttribute("aria-haspopup", "menu");
    expect(findTrigger()).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("menu", { hidden: true }),
    ).not.toBeInTheDocument();
  });

  it("adds no window listener while closed", () => {
    const listen = vi.spyOn(window, "addEventListener");
    mount();
    expect(listen).not.toHaveBeenCalled();
    listen.mockRestore();
  });

  it("is an icon button with no chevron that opens a popover menu", () => {
    mount();
    const trigger = findTrigger();
    expect(trigger).toHaveClass("ds", "button", "tertiary", "icon-button");
    expect(trigger.querySelector(".chevron")).toBeNull();
    const panel = document.getElementById(
      String(trigger.getAttribute("popovertarget")),
    );
    expect(panel).toHaveAttribute("popover", "auto");
  });

  it("names its menu by the column's label", async () => {
    mount();
    fireEvent.click(findTrigger());
    expect(
      await screen.findByRole("menu", { name: "Column options for Status" }),
    ).toBeInTheDocument();
  });

  it("names its menu by a heading that is not text", async () => {
    mount({ header: <b>Status</b> });
    const menu = await openMenu();
    expect(menu).toHaveAccessibleName("Column options for Status");
    expect(menu).toHaveAttribute(
      "aria-labelledby",
      findTrigger().getAttribute("aria-labelledby"),
    );
  });

  it("opens a menu of the column's sort, visibility and place, focusing the first", async () => {
    mount();
    await openMenu();
    expect(listItemNames()).toEqual([
      "Sort ascending",
      "Sort descending",
      "Hide column",
      "Move column left",
      "Move column right",
    ]);
    expect(findTrigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("offers remove where the core lists it", async () => {
    mount({ sort: STATED });
    await openMenu();
    expect(
      screen.getByRole("menuitem", { name: "Remove from sort" }),
    ).toBeInTheDocument();
  });

  it("draws no sort, no separator and no hide where the core lists none", async () => {
    mount({ sort: [], column: listChanges().slice(1) });
    const menu = await openMenu();
    expect(listItemNames()).toEqual(["Move column left", "Move column right"]);
    expect(menu.querySelector("[role=separator], hr")).toBeNull();
  });

  it("puts the reason first and disables every column change while waiting", async () => {
    mount({
      column: listChanges("hide", "move-left", "move-right"),
      columnsReason: "Not yet.",
    });
    await openMenu();
    expect(listItemNames().at(0)).toBe("Not yet.");
    const disabled = screen
      .getAllByRole("menuitem")
      .filter((item) => item.classList.contains("disabled"))
      .map((item) => item.textContent);
    expect(disabled).toEqual([
      "Not yet.",
      "Hide column",
      "Move column left",
      "Move column right",
    ]);
  });

  it("disables the changes a column does not take now, and chooses nothing from them", async () => {
    const { onChangeColumn } = mount({
      sort: [],
      column: listChanges("hide", "move-left"),
    });
    await openMenu();
    const disabled = screen
      .getAllByRole("menuitem")
      .filter((item) => item.classList.contains("disabled"))
      .map((item) => item.textContent);
    expect(disabled).toEqual(["Hide column", "Move column left"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Hide column" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Move column left" }));
    expect(onChangeColumn).not.toHaveBeenCalled();
  });

  it("places the column in the direction chosen and returns focus to the trigger", async () => {
    const { onSort } = mount();
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Sort descending" }));
    expect(onSort).toHaveBeenCalledWith({ ...PLACE, direction: "desc" });
    await waitFor(() => expect(findTrigger()).toHaveFocus());
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Sort ascending" }));
    expect(onSort).toHaveBeenLastCalledWith({ ...PLACE, direction: "asc" });
  });

  it("closes on Escape, returning focus to the trigger", async () => {
    mount();
    findTrigger().focus();
    await openMenu();
    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(findTrigger()).toHaveFocus();
  });

  it("removes the column when remove is chosen", async () => {
    const { onChangeColumn, onSort } = mount({ sort: STATED });
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Remove from sort" }));
    expect(onSort).toHaveBeenCalledExactlyOnceWith(REMOVAL);
    expect(onChangeColumn).not.toHaveBeenCalled();
    await waitFor(() => expect(findTrigger()).toHaveFocus());
  });

  it("hands back each change to the column's visibility and place, returning focus to the trigger", async () => {
    const { onChangeColumn, onSort } = mount();
    for (const [name, change] of [
      ["Hide column", "hide"],
      ["Move column left", "move-left"],
      ["Move column right", "move-right"],
    ] as const) {
      await openMenu();
      fireEvent.click(screen.getByRole("menuitem", { name }));
      expect(onChangeColumn).toHaveBeenLastCalledWith("state", change);
      await waitFor(() => expect(findTrigger()).toHaveFocus());
    }
    expect(onChangeColumn).toHaveBeenCalledTimes(3);
    expect(onSort).not.toHaveBeenCalled();
  });
});
