import type { ButtonProps } from "@canonical/svelte-ds-global";

export interface DropdownButtonItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface DropdownButtonProps
  extends Omit<
    ButtonProps,
    | "value"
    | "popovertarget"
    | "popovertargetaction"
    | "aria-expanded"
    | "aria-controls"
    | "aria-haspopup"
  > {
  /**
   * Groups of mutually exclusive choices, separated visually in the menu.
   * Unlike the flat lists with separator entries of other menus, nested
   * groups cannot produce empty, leading or doubled separators.
   */
  groups: readonly (readonly DropdownButtonItem[])[];
  /** The selected choice. May be bound with bind:value. */
  value?: string;
  /** Label shown when no item matches value and children are not provided. */
  placeholder?: string;
  /** Called when the user chooses a different enabled item. */
  onValueChange?: (value: string, item: DropdownButtonItem) => void;
  /** Accessible name of the menu. Defaults to the trigger's accessible name. */
  menuLabel?: string;
}
