import { LitElement } from "lit";
import type { DataViewsSearchProps } from "./types.js";

/**
 * The search: one input over the fields the source searches.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws. Over a source that declares no search it throws when it
 * draws.
 *
 * @implements ds:global.subcomponent.search_input
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsSearch extends LitElement {}
interface DataViewsSearch extends DataViewsSearchProps {}

export default DataViewsSearch;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-search": DataViewsSearch;
  }
}
