import type { ReactiveController, ReactiveElement } from "lit";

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

  constructor(private readonly host: ReactiveElement) {
    host.addController(this);
  }

  /** A menu opened or closed: its items are drawn again as the state says. */
  set(open: string | null, active: string | null): void {
    this.open = open;
    this.active = active;
    this.intent = "first";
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

  /** Focus goes to the item that is the tab stop, once it is drawn as one. */
  focusActive(): void {
    this.waiting = true;
    this.host.requestUpdate();
  }

  hostConnected(): void {}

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
