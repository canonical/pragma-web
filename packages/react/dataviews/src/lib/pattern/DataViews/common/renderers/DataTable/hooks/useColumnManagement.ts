import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
import {
  createColumnControls,
  createMemoryPresentation,
} from "@canonical/dataviews-core/bindings";
import { type ReactNode, useMemo, useState } from "react";
import {
  useDataViewsValue,
  useFocusRequest,
  useMachine,
  useStableValue,
} from "../../../../../../hooks/index.js";
import { composeMessage } from "../../../../../../utils/index.js";
import type { HeadedDataTableColumn } from "../common/index.js";
import { areColumnsEqual } from "../common/utils/index.js";
import type {
  UseColumnManagementProps,
  UseColumnManagementResult,
} from "./types.js";

/** A column's heading in a sentence, however it is drawn. */
const sayHeading = (
  { header }: HeadedDataTableColumn,
  write: (heading: string) => string,
): ReactNode => composeMessage((place) => write(place(header)));

/**
 * The table's columns, as the core's machine arranges them: which show and
 * in what order, their headings and geometry, what the settings menu lists,
 * the commands that hide, show, move and reset columns, and their no-script
 * links. A hidden column's focus, once lost with its controls, goes to the
 * heading nearest to where it stood.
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
  const state = useDataViewsValue(controls.state);
  useFocusRequest(headerRow, controls, { onlyIfLost: true });
  return {
    ...state,
    columns: controls.state,
    changeColumn: controls.change,
    resetColumns: controls.reset,
    spellHref: controls.spellHref,
  };
}
