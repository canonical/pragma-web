/**
 * What Lit needs of the core beyond `core.ts`, which is a copy of DVB2's
 * `types/core.ts` at pragma-context d2f6bf44. Nothing here is exported from
 * the Lit package.
 */

import type {
  AnswerState,
  DisplayStatus,
  Query,
  ReadonlyChannel,
  RowRecord,
  DataViewsStore as StoreOf1800,
} from "@canonical/dataviews-core";
import type { RowScopes } from "@canonical/dataviews-core/bindings";
import type {
  ChangedMembers,
  ColumnBase,
  ResultGroupState,
  SelectionGroup,
} from "./core.js";

/** The store as DVB14 leaves it, joined from the members `core.ts` changes. */
export type DataViewsStore<TRow extends object = RowRecord> = Omit<
  StoreOf1800<TRow>,
  "visit" | "answer"
> &
  ChangedMembers<TRow>["DataViewsStore"];

/**
 * The row scopes over the renamed store. `core.ts` leaves this function out,
 * though its `visit` argument becomes `selection`: each row's `selected`
 * channel, which a cell is handed, is read from it.
 */
export declare function createRowScopes<TRow extends object>(config: {
  readonly result: ReadonlyChannel<Pick<AnswerState<TRow>, "rows">>;
  readonly selection: SelectionGroup["state"];
  readonly fields: readonly string[];
}): RowScopes<TRow>;

/**
 * #1800's function over the renamed member: it reads `answer.result` today,
 * and `store.result.state` calls that `outcome`.
 */
export declare function resolveDisplayStatus(
  query: Pick<Query, "slice">,
  answer: Pick<ResultGroupState<object>, "outcome" | "resultMatchesQuery">,
): DisplayStatus | null;

/**
 * Throws when a column names no field of the collection, or the columns were
 * declared over another one. `declareColumns` says that a table does this, but
 * `core.ts` names nothing that a table, or a renderer of one's own, can call.
 * React has it today, as `assertColumnsOver`.
 */
export declare function assertColumnsOver(
  columns: readonly ColumnBase[],
  collection: object,
): void;
