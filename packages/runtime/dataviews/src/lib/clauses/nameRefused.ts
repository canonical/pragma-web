import type { ResolvedLabels } from "../labels/index.js";
import type { DataViewsMessages } from "../messages/index.js";
import type { QueryIssue } from "../result/index.js";
import { QUERY_KEYS } from "../wire/index.js";

/**
 * What a refused parameter is called: its field's label, the search's
 * name, or else the parameter as the link spelled it. Pure.
 *
 * @param issue - The refused parameter.
 * @param names - The words the data is named by.
 * @param messages - The root's messages.
 * @returns Its name.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function nameRefused(
  issue: QueryIssue,
  names: ResolvedLabels,
  messages: Pick<DataViewsMessages, "search">,
): string {
  if (issue.field !== null) return names.readFieldLabel(issue.field);
  return issue.parameter === QUERY_KEYS.search
    ? messages.search
    : issue.parameter;
}
