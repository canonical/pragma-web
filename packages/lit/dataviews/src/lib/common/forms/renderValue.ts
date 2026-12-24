import { isServer } from "lit";
import { live } from "lit/directives/live.js";

/**
 * The `.value` of a native input. A server writes the property as its
 * attribute; a browser compares with the input itself, which holds what the
 * reader typed since the last drawing.
 *
 * @param value - What the input shows.
 * @returns What the property's place in a template takes.
 */
export default function renderValue(value: string): unknown {
  return isServer ? value : live(value);
}
