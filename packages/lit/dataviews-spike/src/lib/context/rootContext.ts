import type { DataViewsProvider } from "@canonical/dataviews-core";
import type {
  Announcer,
  BindingContext,
  createFilterInputs,
} from "@canonical/dataviews-core/bindings";
import { createContext } from "@lit/context";

/** The widest provider: a custom element cannot carry type parameters. */
// biome-ignore lint/suspicious/noExplicitAny: a provider is invariant in its fields and rows
export type AnyProvider = DataViewsProvider<any, any>;

/**
 * What one `ds-data-views` root shares with the parts inside it: what the
 * core's machines take, and the root's filter records. Another object only
 * when the provider or the words change.
 */
// biome-ignore lint/suspicious/noExplicitAny: a provider is invariant in its fields and rows
export type RootScope = BindingContext<any, any> & {
  readonly announcer: Announcer;
  // biome-ignore lint/suspicious/noExplicitAny: a custom element cannot carry type parameters
  readonly inputs: ReturnType<typeof createFilterInputs<any, any>>;
};

/**
 * `Symbol.for`, so two copies of the package on one page share the key. A
 * plain symbol would give a part from the second copy no root at all.
 */
const rootContext = createContext<RootScope | undefined>(
  Symbol.for("@canonical/dataviews-lit/root"),
);

export default rootContext;
