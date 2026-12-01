import type { ReactElement } from "react";
import { ScopedPaginationBar } from "../../../../../subcomponent/PaginationBar/index.js";
import { useDataViewsRoot } from "../../../hooks/index.js";
import type { DataViewsPaginationProps } from "./types.js";

/**
 * The pagination bar is anchored to the bottom of the view and lets users move
 * between pages of records. It supports offset and keyset pagination, chosen by
 * the backend's pagination model, with shared controls that differ in what they
 * expose. Use it for machine inventories, order lists and logs too large to
 * load at once.
 *
 * Bound to the enclosing root; throws outside one.
 *
 * `import { DataViewsPagination } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.subcomponent.data_table-pagination_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsPagination(
  props: DataViewsPaginationProps,
): ReactElement {
  const { provider, messages, names } = useDataViewsRoot("DataViewsPagination");
  return (
    <ScopedPaginationBar
      {...props}
      provider={provider}
      messages={messages}
      names={names}
    />
  );
}
