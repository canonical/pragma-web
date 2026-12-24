/**
 * The module of `<ds-renderer-switch>`, a prototype: importing it registers
 * the element, and types its tag. Its default export is the class. No entry
 * of the package exports it: a story or a test imports it from this folder.
 *
 * @packageDocumentation
 */

import type RendererSwitch from "./RendererSwitch.js";

export { default } from "./RendererSwitch.js";
export type { RendererChoice, RendererSwitchProps } from "./types.js";

declare global {
  interface HTMLElementTagNameMap {
    "ds-renderer-switch": RendererSwitch;
  }
}
