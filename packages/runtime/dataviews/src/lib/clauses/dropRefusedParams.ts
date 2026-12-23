import type { QueryIssue } from "../result/index.js";
import { isNarrowingIssue } from "../wire/index.js";

/**
 * An href less the parameters of the refused clauses that narrow, the rest
 * of its spelling kept: where a link that clears those clauses with the rest
 * leads. The names in `keep` stay. Null stays null. Pure.
 *
 * @param href - The href a command was spelled as, or null.
 * @param refused - The refused clauses the query state reports.
 * @param keep - The parameters kept even when refused.
 * @returns The href, or null.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function dropRefusedParams(
  href: string | null,
  refused: readonly QueryIssue[],
  keep: readonly string[],
): string | null {
  if (href === null) return null;
  const start = href.indexOf("?");
  if (start === -1) return href;
  const hash = href.indexOf("#", start);
  const end = hash === -1 ? href.length : hash;
  const params = new URLSearchParams(href.slice(start + 1, end));
  for (const issue of refused) {
    if (isNarrowingIssue(issue) && !keep.includes(issue.parameter)) {
      params.delete(issue.parameter);
    }
  }
  const search = params.toString();
  return `${href.slice(0, start)}${search === "" ? "" : `?${search}`}${href.slice(end)}`;
}
