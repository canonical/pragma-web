import type {
  DataViewsMessages,
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  Announcer,
  FilterHandles,
  ResolvedLabels,
} from "@canonical/dataviews-core/bindings";
import { createContext } from "svelte";

/** The root's value: accessors, so a part follows a replaced provider. */
export type DataViewsRoot = {
  readonly provider: DataViewsProvider;
  readonly handles: FilterHandles<readonly SchemaFieldDefinition[]>;
  /** End the filters' typing: the next text is a history step of its own. */
  readonly endSessions: () => void;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
  readonly announcer: Pick<Announcer, "announce">;
  /** Whether scripts run: false on the server and until the root mounts. */
  readonly hydrated: boolean;
};

/** The enclosing root's value, for a connected part. */
export const [getRoot, setRoot] = createContext<DataViewsRoot>();
