import type { PreferenceScope } from "./types.js";

/**
 * Whether a clear of the scopes removes a key: every key with none; else a
 * key one scope holds, a namespace's or a table's up to its dot, or the
 * one exact key.
 */
export default function isInPreferenceScope(
  key: string,
  scopes: readonly PreferenceScope[] | undefined,
): boolean {
  if (scopes === undefined) {
    return true;
  }
  // A namespace has no dot and a table one; a key has more.
  return scopes.some((scope) =>
    scope.split(".").length > 2 ? key === scope : key.startsWith(`${scope}.`),
  );
}
