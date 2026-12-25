import type { TemplateResult } from "lit";

/** One entry of a menu: an item that does something, or a line between two. */
export type MenuEntry =
  | {
      readonly kind: "item";
      /** Its own among the menu's entries. */
      readonly key: string;
      readonly label: string | TemplateResult;
      /** The words a typed letter finds the item by; without them none does. */
      readonly words?: string | undefined;
      /** It stays in its place, and cannot be chosen now. */
      readonly disabled: boolean;
      /**
       * Where choosing it leads before scripts run: the item is then a link,
       * and one without is hidden until scripts run.
       */
      readonly href?: string | undefined;
    }
  | { readonly kind: "separator"; readonly key: string };

/** A menu a button opens: its entries, its names, and what choosing does. */
export type DropdownMenu = {
  /** Its own among the menus of one shadow root: its ids are spelled from it. */
  readonly id: string;
  /** The icon of the button that opens it. */
  readonly icon: string;
  /** The classes the button takes beside the icon button's own. */
  readonly className?: string | undefined;
  /** The button's name, or the id of what names it. */
  readonly triggerLabel?: string | undefined;
  readonly triggerLabelledBy?: string | undefined;
  /** The button waits: it keeps its name and its place. */
  readonly disabled?: boolean | undefined;
  /**
   * Whether scripts run the menu, as they do unless a server's page is being
   * taken over: without them the popover is a plain list of links, opened by
   * the platform alone.
   */
  readonly scripted?: boolean | undefined;
  /** The menu's own name, or the id of what names it. */
  readonly label?: string | undefined;
  readonly labelledBy?: string | undefined;
  readonly entries: readonly MenuEntry[];
  /** An item was chosen, by a press or by its keys. */
  readonly onSelect: (key: string) => void;
};
