import type { NativeProps, Part } from "../../types.js";

/**
 * Props of the settings menu: its button's own attributes.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataTableSettingsMenuProps = NativeProps<
  "button",
  "type" | "disabled" | "aria-label" | "aria-labelledby"
>;

/** The component, which reads everything else from the enclosing root. */
export type DataTableSettingsMenuComponent = Part<DataTableSettingsMenuProps>;
