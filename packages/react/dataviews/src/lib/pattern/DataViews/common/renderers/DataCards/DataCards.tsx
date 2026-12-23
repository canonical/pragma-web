import type {
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import type { ReactElement } from "react";
import { useLabels, useMessages } from "../../../../../hooks/index.js";
import ScopedDataCards from "./ScopedDataCards.js";
import type { DataCardsProps } from "./types.js";

/**
 * DataCards render the records of one collection as the design system's cards:
 * one card per record on the page, each headed and named by its title field,
 * with the other fields listed beneath it. They are a list, and each card an
 * item of it, so a reader moves through them in order with no key of their
 * own to learn.
 *
 * They render records and nothing else: they do not fetch, sort or page.
 * Their provider is explicit, so the same cards work standalone and inside a
 * DataViews root, and they read what the table reads — the query's rows, the
 * core's status and the selection — so a record selected on a card is
 * selected in every table on the provider. A field's own `cell` renders on a
 * card as it does in a table cell.
 *
 * With `selectable`, each card carries its checkbox, and one checkbox above
 * the cards selects or clears every card on the page, leaving a selection
 * made elsewhere alone. The core's status shows above the cards, as the
 * table's does: in place of them when nothing is displayable, and over them
 * when they no longer answer the query.
 *
 * Every word they render comes from `messages`, over English; the fields and
 * the records are the application's own. Inside a DataViews root the connected
 * cards take the root's words instead.
 *
 * Without scripting the cards are plain list markup drawn on the server with
 * the rows of the URL's query, and their checkboxes native; ordering and
 * paging are the sort panel's and the pagination bar's, placed beside them.
 *
 * Not exported from the package root: a work-in-progress spike, imported from
 * its own module until it is admitted.
 *
 * @implements ds:global.group.cards
 *
 * @note Impure: observes the provider, and its rows' scopes, while mounted.
 *
 * @experimental Pre-release: a work-in-progress spike, not admitted to the
 * package root; its shape may change or it may be withdrawn.
 */
export default function DataCards<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({ messages, labels, ...props }: DataCardsProps<TFields, TRow>): ReactElement {
  if (!isDataViewsProvider(props.provider)) {
    throw new Error(
      "DataCards requires a provider created by createDataViewsProvider",
    );
  }
  const words = useMessages({ messages });
  const names = useLabels(props.provider.collection, { labels });
  return <ScopedDataCards {...props} messages={words} names={names} />;
}
