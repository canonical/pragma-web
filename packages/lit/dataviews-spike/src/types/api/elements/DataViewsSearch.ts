import { LitElement } from "lit";
import type { DataViewsSearchProps } from "../types.js";

/**
 * The search inside a root: a `<search>` with a labelled input.
 *
 * @implements ds:global.subcomponent.search_input
 */
declare class DataViewsSearch extends LitElement {}
interface DataViewsSearch extends DataViewsSearchProps {}
export default DataViewsSearch;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-search": DataViewsSearch;
  }
}
