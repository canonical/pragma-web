import type { Snippet } from "svelte";
import { createContext } from "svelte";

/** What one column draws, as the table reads it. */
// biome-ignore lint/suspicious/noExplicitAny: each column's own types
type Drawn = Snippet<[any]> | undefined;

export type ColumnContentProps = {
  /** The list it belongs to, given by `createColumns`. */
  readonly list: object;
  readonly column: string;
  readonly cell?: Drawn;
  readonly header?: Drawn;
};

/** Where a table's column content registers itself. */
export type ColumnRegistry = {
  readonly columns: object;
  /** Add an entry; the answer removes that entry and no other. */
  readonly register: (entry: Omit<ColumnContentProps, "list">) => () => void;
};

export const [getRegistry, setRegistry] = createContext<ColumnRegistry>();
