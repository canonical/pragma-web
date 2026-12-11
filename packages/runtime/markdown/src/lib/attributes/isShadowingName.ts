import { NAMESPACED_VALUE, NAMING_NAMES } from "./constants.js";

/**
 * Tell whether a property could shadow a page global: an `id` or `name`, in
 * any case, whose value has no hyphen.
 */
export default function isShadowingName(name: string, value: unknown): boolean {
  return (
    NAMING_NAMES.has(name.toLowerCase()) &&
    !NAMESPACED_VALUE.test(String(value))
  );
}
