import getPath from "./getPath.js";
import type { FormOwner, FormValues, Path, PathValue } from "./types.js";

/**
 * Reads a field's value from an owner: through its `getValue` when it has
 * one, or by reading the path in its `values`.
 * @note Pure.
 */
export default function readOwnerValue<
  Values extends FormValues,
  Name extends Path<Values>,
>(owner: FormOwner<Values>, name: Name): PathValue<Values, Name> | undefined {
  return owner.getValue
    ? owner.getValue(name)
    : (getPath(owner.values, name) as PathValue<Values, Name> | undefined);
}
