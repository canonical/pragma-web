import type { ReactiveController, ReactiveElement } from "lit";
import createMenuNavigation from "./createMenuNavigation.js";
import type { MenuEntry } from "./types.js";

/** Where focus goes as a menu opens. */
type FocusIntent = "first" | "last";

/**
 * The menus of one shadow root, as far as they have a state of their own:
 * which one is open, and which of its items is the one tab stop. A menu's
 * popover is the platform's; this follows it, and moves focus.
 */
export default class MenuController implements ReactiveController {
  /** The id of the open menu; one popover of this kind is open at a time. */
  open: string | null = null;
  /** The key of the open menu's item that takes Tab and the focus. */
  active: string | null = null;
  /** Where the next menu to open puts the focus. */
  intent: FocusIntent = "first";
  private waiting = false;
  /** Its letters are the open menu's: another menu starts with none. */
  private readonly navigation = createMenuNavigation();

  constructor(private readonly host: ReactiveElement) {
    host.addController(this);
  }

  /** A menu opened or closed: its items are drawn again as the state says. */
  set(open: string | null, active: string | null): void {
    this.open = open;
    this.active = active;
    this.intent = "first";
    this.navigation.forget();
    this.host.requestUpdate();
  }

  /** Another item is the tab stop, and takes the focus once it is drawn. */
  activate(key: string): void {
    if (this.active !== key) {
      this.active = key;
      this.waiting = true;
      this.host.requestUpdate();
    }
  }

  /** A letter was typed in the open menu: the item it finds is the tab stop. */
  typeLetter(letter: string, entries: readonly MenuEntry[]): void {
    this.moveTo(this.navigation.type(letter, entries, this.active));
  }

  /** Page Up or Page Down was pressed in the open menu: ten entries on. */
  jump(
    key: Parameters<typeof this.navigation.jump>[0],
    entries: readonly MenuEntry[],
  ): void {
    this.moveTo(this.navigation.jump(key, entries, this.active));
  }

  /** Focus goes to the item that is the tab stop, once it is drawn as one. */
  focusActive(): void {
    this.waiting = true;
    this.host.requestUpdate();
  }

  /**
   * A menu the reader opened before scripts ran is open here too, and the
   * item that held the focus as a link takes it back as the menu's tab stop.
   *
   * @param id - The menu's id.
   * @param keys - The keys of its items, in the order drawn.
   */
  takeOver(id: string, keys: readonly string[]): void {
    const root = this.host.renderRoot;
    const panel = [...root.querySelectorAll<HTMLElement>("[popover]")].find(
      (one) => one.id === `${id}-panel`,
    );
    if (panel?.matches(":popover-open") !== true) {
      return;
    }
    const active = (panel.getRootNode() as ShadowRoot | Document).activeElement;
    const at = [
      ...panel.querySelectorAll(".ds.dropdown-button-menu-item"),
    ].indexOf(active as Element);
    this.open = id;
    this.active = keys[at] ?? keys[0] ?? null;
    this.waiting = at >= 0;
    this.host.requestUpdate();
  }

  private moveTo(key: string | undefined): void {
    if (key !== undefined) {
      this.activate(key);
    }
  }

  hostConnected(): void {}

  hostDisconnected(): void {
    this.navigation.forget();
  }

  hostUpdated(): void {
    if (!this.waiting) {
      return;
    }
    this.waiting = false;
    this.host.renderRoot
      .querySelector<HTMLElement>('[role="menuitem"][tabindex="0"]')
      ?.focus();
  }
}
