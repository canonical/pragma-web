import type {
  ColumnBase,
  ColumnControls,
} from "@canonical/dataviews-core/bindings";
import type { Snippet } from "svelte";
import type { DataTableHeaderProps } from "../../columns/index.js";
import type { HeldMachine, MachineScope } from "../../reactivity/index.js";
import type { NativeProps, Part } from "../../types.js";

/** A column as the menu names it: by its heading's text. */
type SettingsMenuColumn = ColumnBase & { readonly header: string };

/** What a table's settings cell puts in reach of the menu drawn in it. */
export type SettingsMenuContext = {
  /** The words the table speaks, and whether scripts run. */
  readonly scope: Pick<MachineScope, "messages" | "scripted">;
  /** The table's columns as they are arranged, and the commands over them. */
  readonly arrangement: HeldMachine<
    ColumnControls<SettingsMenuColumn>["state"] extends {
      readonly get: () => infer TState;
    }
      ? TState
      : never,
    Pick<ColumnControls<SettingsMenuColumn>, "change" | "reset" | "spellHref">
  >;
  /** What draws a column's heading in place of its text, where one does. */
  readonly readHeader: (
    columnId: string,
  ) => Snippet<[DataTableHeaderProps]> | undefined;
};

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
