import { LitElement } from "lit";
import type { PaginationBarProps } from "../types.js";

/**
 * The pagination bar over a provider of its own. It never reads a root.
 *
 * @implements ds:apps.subcomponent.data_table-pagination_bar
 */
declare class PaginationBar extends LitElement {}
interface PaginationBar extends PaginationBarProps {}
export default PaginationBar;

declare global {
  interface HTMLElementTagNameMap {
    "ds-pagination-bar": PaginationBar;
  }
}
