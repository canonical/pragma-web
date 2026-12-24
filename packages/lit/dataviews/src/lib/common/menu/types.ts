import type { TemplateResult } from "lit";

/** One entry of a menu: an item that does something, or a line between two. */
export type MenuEntry =
  | {
      readonly kind: "item";
      /** Its own among the menu's entries. */
      readonly key: string;
      readonly label: string | TemplateResult;
      /** It stays in its place, and cannot be chosen now. */
      readonly disabled: boolean;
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
  /** The id of what names the button. */
  readonly triggerLabelledBy: string;
  /** The menu's own name, or the id of what names it. */
  readonly label?: string | undefined;
  readonly labelledBy?: string | undefined;
  readonly entries: readonly MenuEntry[];
  /** An item was chosen, by a press or by its keys. */
  readonly onSelect: (key: string) => void;
};
