import { LitElement } from "lit";
import type { QueryChipEventMap, QueryChipProps } from "../blocks.types.js";

/**
 * One clause of a query.
 *
 * @implements ds:global_dataviews.component.query_chip
 */
declare class QueryChip extends LitElement {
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
interface QueryChip extends QueryChipProps {}
export default QueryChip;

declare global {
  interface HTMLElementTagNameMap {
    "ds-query-chip": QueryChip;
  }
}
