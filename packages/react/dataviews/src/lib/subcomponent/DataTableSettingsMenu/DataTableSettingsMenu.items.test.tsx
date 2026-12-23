/**
 * The table's settings menu, given its facts by the settings cell: an icon
 * button opening a popover menu of each column's toggle and moves, then the
 * reset; the change chosen handed back and focus returned; and, before
 * scripts run, links.
 */

import type { ColumnChange } from "@canonical/dataviews-core/bindings";
import { installPopoverStandIn } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  expectNoAxeViolations,
  openMenuFrom,
} from "../../../../testing/index.js";
import DataTableSettingsMenu from "./DataTableSettingsMenu.js";
import SettingsMenuContext from "./SettingsMenuContext.js";
import type { SettingsMenuFacts } from "./types.js";

/** The menu as the settings cell draws it, handed these facts. */
const WithFacts = (props: SettingsMenuFacts) => (
  <SettingsMenuContext value={props}>
    <DataTableSettingsMenu />
  </SettingsMenuContext>
);

/** One column's items as the core lists them, these refused. */
const listItems = (
  id: string,
  [toggle, write]: readonly [ColumnChange, (name: string) => string],
  ...refused: readonly ColumnChange[]
): SettingsMenuFacts["settings"][number]["items"] =>
  (
    [
      [toggle, write],
      ["move-left", (name) => `Move ${name} left`],
      ["move-right", (name) => `Move ${name} right`],
    ] as const satisfies readonly (readonly [
      ColumnChange,
      (name: string) => string,
    ])[]
  ).map(([change, say]) => ({
    id: `${change}:${id}`,
    kind: "change",
    write: say,
    disabled: refused.includes(change),
    change,
  }));

const settings: SettingsMenuFacts["settings"] = [
  {
    column: { id: "name", header: "Name", hideable: false },
    items: listItems(
      "name",
      ["hide", (name) => `${name} is always shown`],
      "move-left",
    ),
  },
  {
    column: { id: "status", header: <em>Status</em> },
    items: listItems(
      "status",
      ["hide", (name) => `Hide ${name}`],
      "move-right",
    ),
  },
  {
    column: { id: "cores", header: "Cores" },
    items: listItems(
      "cores",
      ["show", (name) => `Show ${name}`],
      "move-left",
      "move-right",
    ),
  },
];

/** The same, while no column can change. */
const waitingSettings = settings.map(({ column, items }) => ({
  column,
  items: items.map((item) => ({ ...item, disabled: true })),
}));

/** Where each change leads: nowhere for hiding the column always shown. */
const spellHref: SettingsMenuFacts["spellHref"] = (destination) => {
  if (destination === "reset") return "?reset";
  const { column, change } = destination;
  return column === "name" && change === "hide" ? null : `?${change}=${column}`;
};

/** The menu over these settings, every callback a spy. */
const mount = (overrides: Partial<SettingsMenuFacts> = {}) => {
  const props: SettingsMenuFacts = {
    settings,
    resettable: true,
    reason: null,
    hydrated: true,
    onChange: vi.fn(),
    onReset: vi.fn(),
    linked: true,
    spellHref: vi.fn(spellHref),
    ...overrides,
  };
  const view = render(<WithFacts {...props} />);
  return { props, view };
};

const findTrigger = (): HTMLElement =>
  screen.getByRole("button", { name: "Table settings" });

/** Open the menu from its button, and wait for focus to move into it. */
const openMenu = (): Promise<HTMLElement> => openMenuFrom(findTrigger());

/** Choose an item of the open menu, and wait for focus back on the button. */
const choose = async (name: string): Promise<void> => {
  await openMenu();
  fireEvent.click(screen.getByRole("menuitem", { name }));
  await waitFor(() => expect(findTrigger()).toHaveFocus());
};

describe("DataTableSettingsMenu", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => {
    uninstall();
  });

  it("shows why nothing can change yet, first, with every item disabled", async () => {
    mount({ settings: waitingSettings, reason: "Not yet." });
    const menu = await openMenu();
    const items = Array.from(menu.querySelectorAll('[role="menuitem"]'));
    expect(items.at(0)).toHaveTextContent("Not yet.");
    for (const item of items) {
      expect(item).toHaveClass("disabled");
    }
  });

  it("holds a closed menu behind its button, named for what it opens", () => {
    mount();
    expect(findTrigger()).toHaveAttribute("aria-haspopup", "menu");
    expect(findTrigger()).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("menu", { hidden: true }),
    ).not.toBeInTheDocument();
  });

  it("lists each column's toggle and moves in the arrangement's order, then the reset", async () => {
    mount();
    await openMenu();
    const items = screen.getAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Name is always shown",
      "Move Name left",
      "Move Name right",
      "Hide Status",
      "Move Status left",
      "Move Status right",
      "Show Cores",
      "Move Cores left",
      "Move Cores right",
      "Reset table settings",
    ]);
    // Disabled where the change would do nothing; the column that cannot be
    // hidden says so on an item a keyboard still reaches.
    expect(
      items
        .filter((item) => item.classList.contains("disabled"))
        .map((item) => item.textContent),
    ).toEqual([
      "Move Name left",
      "Move Status right",
      "Move Cores left",
      "Move Cores right",
    ]);
    expect(screen.getByRole("menu", { name: "Table settings" })).toBeVisible();
    expect(
      screen.getByRole("menuitem", { name: "Name is always shown" }),
    ).toHaveFocus();
  });

  it("hands back the change chosen and returns focus to its button", async () => {
    const { props } = mount();
    await choose("Hide Status");
    expect(props.onChange).toHaveBeenCalledWith("status", "hide");
    await choose("Show Cores");
    expect(props.onChange).toHaveBeenLastCalledWith("cores", "show");
    await choose("Move Name right");
    expect(props.onChange).toHaveBeenLastCalledWith("name", "move-right");
    await choose("Name is always shown");
    expect(props.onChange).toHaveBeenLastCalledWith("name", "hide");
    await choose("Reset table settings");
    expect(props.onReset).toHaveBeenCalledTimes(1);
    expect(props.onChange).toHaveBeenCalledTimes(4);
  });

  it("closes on Escape, returning focus to its button", async () => {
    mount();
    findTrigger().focus();
    await openMenu();
    fireEvent.keyDown(document.activeElement ?? document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(findTrigger()).toHaveFocus();
  });

  it("chooses nothing from a disabled item", async () => {
    const { props } = mount({ resettable: false });
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Move Name left" }));
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Reset table settings" }),
    );
    expect(props.onChange).not.toHaveBeenCalled();
    expect(props.onReset).not.toHaveBeenCalled();
  });

  it("has no axe violations closed or open", async () => {
    const { view } = mount();
    await expectNoAxeViolations(view.container);
    await openMenu();
    await expectNoAxeViolations(document.body);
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

  describe("before scripts run", () => {
    it("is a closed popover of the links each available change leads to", async () => {
      const { props, view } = mount({ hydrated: false });
      const trigger = findTrigger();
      const panel = document.getElementById(
        String(trigger.getAttribute("popovertarget")),
      );
      expect(view.container).toContainElement(panel);
      expect(
        screen
          .getAllByRole("link", { hidden: true })
          .map((link) => [link.textContent, link.getAttribute("href")]),
      ).toEqual([
        ["Move Name right", "?move-right=name"],
        ["Hide Status", "?hide=status"],
        ["Move Status left", "?move-left=status"],
        ["Show Cores", "?show=cores"],
        ["Reset table settings", "?reset"],
      ]);
      // The column that cannot be hidden says so, on an item scripts drive.
      expect(panel).toHaveTextContent("Name is always shown");
      // Nothing is spelled for an item that cannot be chosen.
      expect(props.spellHref).toHaveBeenCalledTimes(6);
      await expectNoAxeViolations(view.container);
    });

    it("offers no reset link while there is nothing to reset", () => {
      mount({ hydrated: false, resettable: false });
      expect(
        screen.queryByRole("link", {
          name: "Reset table settings",
          hidden: true,
        }),
      ).not.toBeInTheDocument();
      // The disabled reset waits for scripts, hidden until they run.
      expect(
        screen
          .getByText("Reset table settings")
          .closest("[data-requires-script]"),
      ).not.toBeNull();
    });

    it("offers no link where no link leads anywhere", () => {
      const { view } = mount({
        hydrated: false,
        linked: false,
        spellHref: () => null,
      });
      expect(view.container.querySelector("a")).toBeNull();
      expect(findTrigger()).toBeDisabled();
    });

    // A reader already on a link as scripts take over is handed to the
    // button: proven through a real hydration in the settings part's tests.
    it("leaves focus alone as scripts take over", () => {
      const { props, view } = mount({ hydrated: false });
      view.rerender(<WithFacts {...props} hydrated />);
      expect(findTrigger()).not.toHaveFocus();
      // Without a disclosure at all, as without a location, nothing moves.
      const unlocated = { ...props, linked: false, spellHref: () => null };
      view.rerender(<WithFacts {...unlocated} hydrated={false} />);
      view.rerender(<WithFacts {...unlocated} hydrated />);
      expect(findTrigger()).not.toHaveFocus();
    });
  });
});
