/** One thing a menu's item does, by its own key among the items. */
export type DropdownMenuItem = {
  readonly key: string;
  readonly label: string;
  /** It stays in its place, and cannot be chosen. */
  readonly disabled?: boolean | undefined;
};

/** A line between two groups of items. */
export type DropdownMenuSeparator = {
  readonly type: "separator";
  readonly key: string;
};

/** What a menu lists, in order. */
export type DropdownMenuEntry = DropdownMenuItem | DropdownMenuSeparator;
