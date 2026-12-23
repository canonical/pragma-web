import {
  isInPreferenceScope,
  type PreferenceScope,
} from "../presentation/index.js";
import type { PreferencePath, ResetConfig, ResetPath } from "../store/index.js";
import type { PlannedPreference, ResetPlan } from "./types.js";

/** Where a preference path's scope starts: after `preferences.`. */
const SCOPE_START = "preferences.".length;

/** Whether a string is a preference scope: the table namespace or below it. */
const isPreferenceScope = (value: string): value is PreferenceScope =>
  value === "table" || value.startsWith("table.");

/** A preference path with its scope, none for every preference. */
const readPlanned = (path: PreferencePath): PlannedPreference => {
  if (path === "preferences") {
    return { path, scope: undefined };
  }
  const scope = path.slice(SCOPE_START);
  if (!isPreferenceScope(scope)) {
    throw new TypeError(`"${path}" names no preference namespace`);
  }
  return { path, scope };
};

/** Whether one planned preference removes every key another does. */
const covers = (outer: PlannedPreference, inner: PlannedPreference): boolean =>
  outer.scope === undefined ||
  (inner.scope !== undefined &&
    (inner.scope === outer.scope ||
      isInPreferenceScope(inner.scope, [outer.scope])));

/** A bare reset: the query, every preference, the selection and the generation. */
const BARE: ResetPlan = Object.freeze({
  bare: true,
  query: true,
  preferences: Object.freeze([readPlanned("preferences")]),
  scopes: undefined,
});

/** The scopes one clear of the planned paths removes: none for every key. */
const readScopes = (
  planned: readonly PlannedPreference[],
): readonly PreferenceScope[] | undefined => {
  const scopes: PreferenceScope[] = [];
  for (const { scope } of planned) {
    if (scope === undefined) {
      return undefined;
    }
    scopes.push(scope);
  }
  return Object.freeze(scopes);
};

/**
 * Read what a reset's config removes: whether it is bare, whether it lands
 * the query, and the preference paths it clears, each with its scope. A
 * path another path covers, or repeats, collapses into it, so order and
 * repetition mean nothing.
 */
export default function planReset(config: ResetConfig | undefined): ResetPlan {
  const at = config?.at;
  if (at === undefined) {
    return BARE;
  }
  const paths: readonly ResetPath[] = typeof at === "string" ? [at] : at;
  const planned = paths
    .filter((path): path is PreferencePath => path !== "query")
    .map(readPlanned);
  const preferences = Object.freeze(
    planned.filter(
      (path, index) =>
        !planned.some(
          (other, at) =>
            at !== index &&
            covers(other, path) &&
            (other.scope !== path.scope || at < index),
        ),
    ),
  );
  return Object.freeze({
    bare: false,
    query: paths.includes("query"),
    preferences,
    scopes: readScopes(preferences),
  });
}
