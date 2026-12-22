import { LitElement } from "lit";
import type { FilterOptionsEventMap, FilterOptionsProps } from "../blocks.types.js";

/**
 * A filter's few values as words, each a link or a button.
 *
 * @implements ds:global_dataviews.component.filter_options (proposed)
 */
declare class FilterOptions extends LitElement {
  addEventListener<K extends keyof FilterOptionsEventMap>(
    type: K,
    listener: (this: this, event: FilterOptionsEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
}
interface FilterOptions extends FilterOptionsProps {}
export default FilterOptions;

declare global {
  interface HTMLElementTagNameMap {
    "ds-filter-options": FilterOptions;
  }
}
