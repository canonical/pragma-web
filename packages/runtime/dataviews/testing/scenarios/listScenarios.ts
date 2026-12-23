import {
  BAR_CLAUSE_CASES,
  BAR_FOCUS_CASES,
  BAR_NARROW_CASES,
  BAR_QUICK_CASES,
  BAR_STATE_CASES,
  ENDPOINT_CASES,
  FILTER_CASES,
  PAGINATION_CASES,
  RECORD_CASES,
  SAVED_VIEW_CASES,
  SEARCH_CASES,
  SELECTION_CASES,
  SETTINGS_CASES,
  SORT_PANEL_CASES,
  TABLE_CASES,
} from "./cases/index.js";
import { runCase } from "./runner/index.js";
import type { Scenario } from "./types.js";

const CASES = [
  ...BAR_CLAUSE_CASES,
  ...BAR_STATE_CASES,
  ...BAR_FOCUS_CASES,
  ...BAR_QUICK_CASES,
  ...BAR_NARROW_CASES,
  ...SEARCH_CASES,
  ...FILTER_CASES,
  ...SORT_PANEL_CASES,
  ...PAGINATION_CASES,
  ...SAVED_VIEW_CASES,
  ...TABLE_CASES,
  ...SETTINGS_CASES,
  ...SELECTION_CASES,
  ...RECORD_CASES,
  ...ENDPOINT_CASES,
];

/**
 * List the scenarios of the named parts, or every one: what a reader finds
 * and does, said without a framework, for each binding to run over its own
 * page.
 *
 * @throws Over a part no scenario is about.
 *
 * @example
 * ```ts
 * it.each(listScenarios(["QueryBar"]))("$id $title", ({ run }) => run(mount));
 * ```
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function listScenarios(
  parts?: readonly string[],
): readonly Scenario[] {
  const unknown = parts?.find(
    (name) => !CASES.some(({ part }) => part === name),
  );
  if (unknown !== undefined) throw new Error(`no scenario of "${unknown}"`);
  return CASES.filter(
    ({ part }) => parts === undefined || parts.includes(part),
  ).map((scenario) => ({
    id: scenario.id,
    title: scenario.title,
    part: scenario.part,
    run: (mount) => runCase(scenario, mount),
  }));
}
