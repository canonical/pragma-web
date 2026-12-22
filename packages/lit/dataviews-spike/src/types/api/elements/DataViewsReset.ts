import { LitElement } from "lit";
import type { DataViewsResetProps } from "../types.js";

/**
 * Resets inside a root: a link where the query can be spelled, else a button.
 *
 * @implements ds:apps.subcomponent.data_views-reset (proposed)
 */
declare class DataViewsReset extends LitElement {}
interface DataViewsReset extends DataViewsResetProps {}
export default DataViewsReset;

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-reset": DataViewsReset;
  }
}
