import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ReactElement } from "react";
import { Announcer } from "../../common/index.js";
import Context from "./Context.js";
import { useProviderState } from "./hooks/index.js";
import type { DataViewsProps } from "./types.js";

/**
 * DataViews presents one collection of records with search, filters, sorting,
 * pagination and saved views around a renderer, such as a table or cards. Every
 * part reads and edits the same view, so each renderer shows the same query and
 * the same selection. Use it for machine inventories, order lists and audit
 * logs, where users narrow a large collection and act on what they find.
 *
 * Mounts the provider for its parts, and says their outcomes through one polite
 * live region, rendered after its children. A second root over the same provider
 * has its own region, and says nothing of this one's commands. No element wraps
 * the children.
 *
 * `import { DataViews } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.pattern.data_views
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function Provider<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider,
  messages,
  labels,
  children,
}: DataViewsProps<TFields, TRow>): ReactElement {
  const value = useProviderState(provider, { messages, labels });
  return (
    <Context value={value}>
      {children}
      <Announcer ref={value.announcer} />
    </Context>
  );
}

// The name it is imported under, which React's tools show.
Provider.displayName = "DataViews";
