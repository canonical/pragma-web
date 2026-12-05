import {
  EVENT_HANDLER_ATTRIBUTE,
  REFUSED_TAG_ATTRIBUTES,
} from "./constants.js";

/**
 * Tell whether a tag may carry an attribute of this name: any name but an
 * event handler (`on*`) and the names in `REFUSED_TAG_ATTRIBUTES`.
 */
export default function isAllowedTagAttribute(name: string): boolean {
  return !(
    EVENT_HANDLER_ATTRIBUTE.test(name) || REFUSED_TAG_ATTRIBUTES.has(name)
  );
}
