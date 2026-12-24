/**
 * The module of `<ds-data-views-cards>`, a prototype: importing it registers
 * the element, and types its tag. Its default export is the class. No entry
 * of the package exports it: a story or a test imports it from this folder.
 *
 * @packageDocumentation
 */

import type DataViewsCards from "./DataViewsCards.js";

export { default } from "./DataViewsCards.js";
export type { DataViewsCardsProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views-cards": DataViewsCards;
  }
}
