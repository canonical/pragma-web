import { TAG_NAME } from "./constants.js";

/**
 * Tell whether a name is one a text may use as a tag: it starts with a
 * capital letter. In a components map, these keys are the allowed tags; the
 * lower-case keys replace HTML elements.
 */
export default function isTagName(name: string): boolean {
  return TAG_NAME.test(name);
}
