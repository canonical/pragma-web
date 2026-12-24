import { isServer, nothing } from "lit";
import { live } from "lit/directives/live.js";

/**
 * A boolean property of a native control, such as `.checked` or `.selected`.
 * A server writes a property as its attribute, and a false one as
 * `checked="false"`, which checks the box: false is left out there. A browser
 * compares with the control itself, which the reader may have moved since
 * the last drawing.
 *
 * @param on - Whether the property is set.
 * @returns What the property's place in a template takes.
 */
export default function renderFlag(on: boolean): unknown {
  return isServer ? on || nothing : live(on);
}
