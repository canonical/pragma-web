import type { RowRecord } from "@canonical/dataviews-core";
import type { ReactElement } from "react";
import { useDataViewsRoot } from "../../../hooks/index.js";
import { narrowRootRecords } from "../../utils/index.js";
import ScopedDataCards from "./ScopedDataCards.js";
import type { DataViewsDataCardsProps } from "./types.js";

/**
 * The collection's records as cards, bound to the enclosing root's provider.
 *
 * It renders exactly what `DataCards` renders for that provider. The difference is
 * where the provider and the words come from: this part reads the root it is
 * placed in, and throws outside one, rather than taking a provider or messages
 * of its own. So a table and cards placed in one root share one query, one set
 * of rows, one selection and one set of words.
 *
 * Not exported from the package root, nor placed on `DataViews`: a
 * work-in-progress spike, imported from its own module until it is admitted.
 *
 * @implements ds:global.group.cards
 *
 * @experimental Pre-release: a work-in-progress spike, not admitted to the
 * package root; its shape may change or it may be withdrawn.
 */
export default function ConnectedDataCards<TRow extends object = RowRecord>(
  props: DataViewsDataCardsProps<TRow>,
): ReactElement {
  const { provider, messages, names } = useDataViewsRoot("DataViews.DataCards");
  return (
    <ScopedDataCards
      {...props}
      provider={narrowRootRecords(provider, props.fields, "DataCards")}
      messages={messages}
      names={names}
    />
  );
}

ConnectedDataCards.displayName = "DataViews.DataCards";
