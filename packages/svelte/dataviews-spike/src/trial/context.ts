import type {
  DataViewsProvider,
  FilterHandles,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import { createContext } from "svelte";
import type { DataViewsScope } from "../types/api/scope.js";

export type WideProvider = DataViewsProvider;
/** Over the core as #1800 leaves it: its groups keep their earlier names. */
// biome-ignore lint/suspicious/noExplicitAny: the witness proves the types
export type AnyScope = Omit<DataViewsScope<any, any>, "store"> & {
  readonly store: WideProvider["store"];
};
export type WideHandles = FilterHandles<readonly SchemaFieldDefinition[]>;

export const [getScope, setScope, hasScope] = createContext<AnyScope>();

/** What a column draws, as the table reads it. */
// biome-ignore lint/suspicious/noExplicitAny: each column's own types
type Content = Snippet<[any]> | undefined;
export type Registry = {
  readonly columns: unknown;
  readonly register: (
    column: string,
    content: { readonly cell: Content; readonly header: Content },
  ) => () => void;
};
export const [getRegistry, setRegistry, hasRegistry] =
  createContext<Registry>();
