import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
import {
  assertInvariant,
  createColumnControls,
  createMemoryPresentation,
} from "@canonical/dataviews-core/bindings";
import { type ReactNode, useCallback, useMemo, useState } from "react";
import {
  useDataViewsValue,
  useFocusRequest,
  useMachine,
  useStableValue,
} from "../../../../../../hooks/index.js";
import {
  type ColumnChange,
  type SettingsDestinations,
  spellDestinationKey,
} from "../../../../../../subcomponent/DataTableSettingsMenu/index.js";
import { composeMessage } from "../../../../../../utils/index.js";
import type { HeadedDataTableColumn } from "../common/index.js";
import { areColumnsEqual } from "../common/utils/index.js";
import type {
  UseColumnManagementProps,
  UseColumnManagementResult,
} from "./types.js";

/** Every change, in the order a column lists them. */
const COLUMN_CHANGES = [
  "hide",
  "show",
  "move-left",
  "move-right",
] as const satisfies readonly ColumnChange[];

/** A column's heading in a sentence, however it is drawn. */
const sayHeading = (
  { header }: HeadedDataTableColumn,
  write: (heading: string) => string,
): ReactNode => composeMessage((place) => write(place(header)));

/**
 * The table's columns, as the core's machine arranges them: which show and
 * in what order, their geometry, each column's changes, the commands that
 * hide, show, move and reset columns, and their no-script links. A hidden
 * column's focus, once lost with its controls, goes to the heading nearest
 * to where it stood.
 *
 * The core compares columns by identity, so a list a caller rebuilds on
 * every render is handed over only once it says something else.
 */
export default function useColumnManagement<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TColumn extends HeadedDataTableColumn,
>(
  ...[
    { provider, messages, names, announce },
    columns,
    headerRow,
    { id } = {},
  ]: UseColumnManagementProps<TFields, TRow, TColumn>
): UseColumnManagementResult<TColumn> {
  const declared = useStableValue(columns, areColumnsEqual);
  // Built once for the mount, and read only while the table has no id.
  const [preferences] = useState(createMemoryPresentation);
  const config = useMemo(
    () => ({ table: id, columns: declared, preferences, sayHeading }),
    [id, declared, preferences],
  );
  const controls = useMachine(
    createColumnControls<TFields, TRow, ReactNode, TColumn>,
    { provider, messages, names, announce },
    config,
  );
  const { shown, settings, resettable, waiting, geometry } = useDataViewsValue(
    controls.state,
  );
  useFocusRequest(headerRow, controls, { onlyIfLost: true });
  // As the menus read them, at one reference while the core's list is.
  const listed = useMemo(
    () =>
      settings.map(({ column: { id, header }, hidden, hideable, changes }) => ({
        column: { id, header, hideable },
        hidden,
        offers: changes,
      })),
    [settings],
  );
  const byId = useMemo(
    () => new Map(settings.map((setting) => [setting.column.id, setting])),
    [settings],
  );
  const readSetting = (columnId: string) =>
    assertInvariant(byId.get(columnId), `no column "${columnId}" is declared`);
  const listDestinations = useCallback((): SettingsDestinations | null => {
    const reset = controls.spellHref("reset");
    if (reset === null) return null;
    const changes = new Map<string, string>();
    for (const { column } of settings) {
      for (const change of COLUMN_CHANGES) {
        const href = controls.spellHref({ column: column.id, change });
        if (href !== null) {
          changes.set(spellDestinationKey(column.id, change), href);
        }
      }
    }
    return { changes, reset };
  }, [controls, settings]);

  return {
    columns: controls.state,
    shown,
    geometry,
    settings: listed,
    readOffers: (columnId) => readSetting(columnId).changes,
    isHideable: (columnId) => readSetting(columnId).hideable,
    resettable,
    reason: waiting,
    changeColumn: controls.change,
    resetColumns: controls.reset,
    listDestinations,
  };
}
