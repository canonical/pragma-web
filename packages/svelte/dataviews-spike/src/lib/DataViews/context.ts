import type {
  DataViewsMessages,
  DataViewsProvider,
  FilterHandles,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { getContext, setContext } from "svelte";

/** The root's value: accessors, so a part follows a replaced provider. */
export type DataViewsRoot = {
  readonly provider: DataViewsProvider;
  readonly filters: FilterHandles<readonly SchemaFieldDefinition[]>;
  readonly messages: DataViewsMessages;
  /** Whether scripts run: false on the server and until the root mounts. */
  readonly hydrated: boolean;
  /**
   * Run an edit once the provider is observed. A control changed before
   * hydration reports it while it hydrates, and the provider's first observer
   * reads the location over any query set before it.
   */
  readonly applyEdit: (edit: () => void) => void;
};

const KEY = Symbol("dataviews");

export const setDataViewsRoot = (root: DataViewsRoot): void => {
  setContext(KEY, root);
};

/** The enclosing root's value, for a connected part. */
export const getDataViewsRoot = (part: string): DataViewsRoot => {
  const root = getContext<DataViewsRoot | undefined>(KEY);
  if (root === undefined) {
    throw new Error(`${part} must be used inside a DataViews root`);
  }
  return root;
};
