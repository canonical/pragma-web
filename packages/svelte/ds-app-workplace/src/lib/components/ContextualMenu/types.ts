import type { ButtonProps } from "@canonical/svelte-ds-global";

interface ContextualMenuItem {
  /** Unique among the entries at the same level. */
  key: string;
  label: string;
  disabled?: boolean;
}

export interface ContextualMenuAction extends ContextualMenuItem {
  type: "action";
}

export interface ContextualMenuSubmenu extends ContextualMenuItem {
  type: "submenu";
  items: readonly ContextualMenuEntry[];
}

export interface ContextualMenuSeparator {
  type: "separator";
  key: string;
}

export type ContextualMenuEntry =
  | ContextualMenuAction
  | ContextualMenuSubmenu
  | ContextualMenuSeparator;

export interface ContextualMenuProps
  extends Omit<
    ButtonProps,
    | "value"
    | "loading"
    | "loadingLabel"
    | "popovertarget"
    | "popovertargetaction"
    | "aria-expanded"
    | "aria-controls"
    | "aria-haspopup"
  > {
  /** Accessible name of the menu. Defaults to the trigger's accessible name. */
  label?: string;
  /** Actions, separators and nested submenus in display order. */
  items: readonly ContextualMenuEntry[];
  /** Called on every activation of an enabled action, not when opening a submenu. */
  onSelect: (item: ContextualMenuAction) => void;
}
