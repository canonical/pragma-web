/** What the cards' private parts share. */

import type { ColumnContent } from "../../../columns/types.js";
import type { PartScope } from "../../../scope/types.js";

/** Names a record's card, over any record. */
export type RowLabeller = (row: never, rowId: string) => string;

/** What the cards hand each of their parts. */
export type CardsReach = {
  /** The provider and words the cards work with. */
  readonly scope: PartScope;
  /**
   * What the application draws for a column: of two contents for one
   * column, the one that started last. Undefined where it draws nothing.
   */
  readonly readContent: (columnId: string) => ColumnContent | undefined;
};
