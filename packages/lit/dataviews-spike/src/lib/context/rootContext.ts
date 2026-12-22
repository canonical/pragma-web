import type {
  DataViewsMessages,
  DataViewsProvider,
} from "@canonical/dataviews-core";
import type { FilterInputs } from "@canonical/dataviews-core/bindings";
import { createContext } from "@lit/context";

/** The widest provider: a custom element cannot carry type parameters. */
// biome-ignore lint/suspicious/noExplicitAny: a provider is invariant in its fields and rows
export type AnyProvider = DataViewsProvider<any, any>;

/**
 * What one `ds-data-views` root shares with the parts inside it: one object
 * for the life of its provider. Everything that moves is a channel on it.
 */
export type RootScope = {
  readonly provider: AnyProvider;
  /** The root's filter records: per root, not per provider (DT.116). */
  // biome-ignore lint/suspicious/noExplicitAny: a custom element cannot carry type parameters
  readonly inputs: FilterInputs<any>;
  readonly messages: DataViewsMessages;
};

/**
 * `Symbol.for`, so two copies of the package on one page share the key. A
 * plain symbol would give a part from the second copy no root at all.
 */
const rootContext = createContext<RootScope | undefined>(
  Symbol.for("@canonical/dataviews-lit/root"),
);

export default rootContext;
