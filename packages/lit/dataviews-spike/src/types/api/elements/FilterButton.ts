import { LitElement } from "lit";
import type { FilterButtonEventMap, FilterButtonProps } from "../blocks.types.js";

/**
 * A filter behind a button. Slot `panel`: the control, with its whole form.
 *
 * @implements ds:global_dataviews.component.filter_button
 */
declare class FilterButton extends LitElement {
  addEventListener<K extends keyof FilterButtonEventMap>(
    type: K,
    listener: (this: this, event: FilterButtonEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  /** Opens the panel; nothing while it is open. */
  show(): void;
  hide(): void;
  toggle(): void;
}
interface FilterButton extends FilterButtonProps {}
export default FilterButton;

declare global {
  interface HTMLElementTagNameMap {
    "ds-filter-button": FilterButton;
  }
}
