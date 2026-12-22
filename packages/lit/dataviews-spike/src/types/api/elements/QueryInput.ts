import { LitElement } from "lit";
import type { QueryInputEventMap, QueryInputProps } from "../blocks.types.js";

/**
 * The query's text entry, its chips and its suggestions, in one toolbar.
 *
 * @implements ds:global_dataviews.subcomponent.query_input
 */
declare class QueryInput extends LitElement {
  addEventListener<K extends keyof QueryInputEventMap>(
    type: K,
    listener: (this: this, event: QueryInputEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
}
interface QueryInput extends QueryInputProps {}
export default QueryInput;

declare global {
  interface HTMLElementTagNameMap {
    "ds-query-input": QueryInput;
  }
}
