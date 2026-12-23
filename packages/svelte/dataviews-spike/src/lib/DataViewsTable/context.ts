import { createContext } from "svelte";
import type { TableColumns } from "./types.js";

/** The table its settings cell is in. */
export const [getTable, setTable] = createContext<{
  readonly columns: {
    readonly state: ReturnType<TableColumns["state"]["get"]>;
    readonly machine: TableColumns;
  };
}>();
