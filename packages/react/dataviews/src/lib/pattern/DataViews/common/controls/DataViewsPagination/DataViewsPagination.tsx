import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ReactElement } from "react";
import { ScopedPaginationBar } from "../../../../../subcomponent/PaginationBar/index.js";
import { usePartScope } from "../../../hooks/index.js";
import type { DataViewsPaginationProps } from "./types.js";

/**
 * The pagination bar is anchored to the bottom of the view and lets users move
 * between pages of records. It supports offset and keyset pagination, chosen by
 * the backend's pagination model, with shared controls that differ in what they
 * expose. Use it for machine inventories, order lists and logs too large to
 * load at once.
 *
 * Reads the enclosing root, or the `provider` it is given, with its own words
 * then. It shows the page size, which rows are on screen out of how many, and
 * the way to every page the collection can reach: a link or a GET form before
 * scripts run, moving the window in place after. A focused control that
 * becomes unavailable hands the focus to the page select. The design system's
 * keyset variant is the core's `cursor` pagination kind.
 *
 * `import { DataViewsPagination } from "@canonical/dataviews-react";`
 *
 * @throws With neither a provider nor a root.
 *
 * @implements ds:apps.subcomponent.data_table-pagination_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsPagination<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider: given,
  messages: words,
  labels,
  ...props
}: DataViewsPaginationProps<TFields, TRow>): ReactElement {
  const { provider, messages, names } = usePartScope("DataViewsPagination", {
    provider: given,
    messages: words,
    labels,
  });
  return (
    <ScopedPaginationBar
      {...props}
      provider={provider}
      messages={messages}
      names={names}
    />
  );
}
