/** What the cards' private parts share. */

import type { RowScopes } from "@canonical/dataviews-core/bindings";
import type { DataTableColumn } from "../../../columns/index.js";
import type { RootValue } from "../../../common/context/types.js";

/**
 * One column as a card draws it: over any record.
 *
 * @experimental Private to the prototype cards, and may change with them.
 */
export type CardColumn = DataTableColumn<never>;

/**
 * What the cards hand each of their parts.
 *
 * @experimental Private to the prototype cards, and may change with them.
 */
export type CardsView = {
  /** The provider and the words the cards work with. */
  readonly scope: RootValue;
  /** Whether scripts run the cards: a checkbox waits for them. */
  readonly scripted: boolean;
  /** The rows of the page, and each one's channels. */
  readonly scopes: RowScopes<object>;
  /** The column that heads each card and names it. */
  readonly title: CardColumn;
  /** The columns listed beneath the title, in order. */
  readonly details: readonly CardColumn[];
  readonly selectable: boolean;
  readonly getRowLabel: ((record: never, rowId: string) => string) | undefined;
};
