import { installPopoverStandIn } from "@canonical/dataviews-core/testing";
import { html, LitElement } from "lit";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { drawPage, flushUpdates } from "../../../../testing/index.js";
import MenuController from "./MenuController.js";
import renderDropdownMenu from "./renderDropdownMenu.js";

const onSelect = vi.fn();

class WithMenu extends LitElement {
  private readonly menus = new MenuController(this);

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    return html`<span id="name" hidden>Column options</span
      >${renderDropdownMenu(this.menus, {
        id: "columns",
        icon: "menu-contextual",
        triggerLabelledBy: "name",
        label: "Column options",
        entries: [
          {
            kind: "item",
            key: "asc",
            label: "Sort ascending",
            disabled: false,
          },
          { kind: "separator", key: "line" },
          { kind: "item", key: "hide", label: "Hide column", disabled: true },
          { kind: "item", key: "move", label: "Move right", disabled: false },
        ],
        onSelect,
      })}`;
  }
}
customElements.define("test-with-menu", WithMenu);

const settle = async (page: ParentNode): Promise<void> => {
  await Promise.resolve();
  flushUpdates(page);
};

describe("renderDropdownMenu", () => {
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => uninstall());

  const draw = () => {
    onSelect.mockClear();
    const page = drawPage(html`<test-with-menu></test-with-menu>`);
    const root = page.querySelector("test-with-menu")?.shadowRoot;
    const trigger = root?.querySelector("button");
    if (root == null || trigger == null) throw new Error("expected the menu");
    const listItems = () => [
      ...root.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ];
    return { page, root, trigger, listItems };
  };

  it("is a button that says it opens a menu, and no menu while it is closed", () => {
    const { root, trigger } = draw();

    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.getAttribute("aria-labelledby")).toBe("name");
    expect(root.querySelector('[role="menu"]')).toBeNull();
    expect(root.querySelector("[popover]")?.className).toBe(
      "ds dropdown-button-panel surface",
    );
  });

  it("opens on a press, with its first item the tab stop and focused", async () => {
    const { page, root, trigger, listItems } = draw();

    trigger.click();
    await settle(page);

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(
      root.querySelector('[role="menu"]')?.getAttribute("aria-label"),
    ).toBe("Column options");
    expect(listItems().map((item) => item.tabIndex)).toEqual([0, -1, -1]);
    expect(root.activeElement?.textContent).toBe("Sort ascending");
  });

  it("walks its items by the arrows, Home and End, past the disabled one", async () => {
    const { page, root, trigger } = draw();
    trigger.click();
    await settle(page);
    const press = (key: string) => {
      root.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
      flushUpdates(page);
    };

    press("ArrowDown");
    expect(root.activeElement?.textContent).toBe("Move right");
    press("ArrowDown");
    expect(root.activeElement?.textContent).toBe("Sort ascending");
    press("End");
    expect(root.activeElement?.textContent).toBe("Move right");
    press("Home");
    expect(root.activeElement?.textContent).toBe("Sort ascending");
  });

  it("tells the item chosen, closes, and gives the focus back to its button", async () => {
    const { page, root, trigger, listItems } = draw();
    trigger.click();
    await settle(page);

    listItems().at(-1)?.click();
    await settle(page);

    expect(onSelect).toHaveBeenCalledWith("move");
    expect(root.querySelector('[role="menu"]')).toBeNull();
    expect(root.activeElement).toBe(trigger);
  });

  it("chooses nothing by a disabled item, and stays open", async () => {
    const { page, root, trigger } = draw();
    trigger.click();
    await settle(page);

    root.querySelector<HTMLElement>('[aria-disabled="true"]')?.click();
    await settle(page);

    expect(onSelect).not.toHaveBeenCalled();
    expect(root.querySelector('[role="menu"]')).not.toBeNull();
  });
});
