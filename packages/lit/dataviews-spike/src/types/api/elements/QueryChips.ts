import { LitElement } from "lit";
import type { QueryChipEventMap, QueryChipsProps } from "../blocks.types.js";

/**
 * A named list of query chips.
 *
 * @implements ds:global_dataviews.group.query_chips
 */
declare class QueryChips extends LitElement {
  addEventListener<K extends keyof QueryChipEventMap>(
    type: K,
    listener: (this: this, event: QueryChipEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
}
interface QueryChips extends QueryChipsProps {}
export default QueryChips;

declare global {
  interface HTMLElementTagNameMap {
    "ds-query-chips": QueryChips;
  }
}
