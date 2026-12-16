import type { PrismEntityListQuery } from "../graphql/index.js";
import { PAGE_SIZE } from "./constants.js";
import type { EntityListSearch } from "./types.js";

/**
 * The list query's variables for a page: forward after a cursor, back before
 * one, or the first page. The route's `warm` and the page read the same
 * variables, so the page finds what the server fetched.
 */
export default function readPageVariables(
  classId: string,
  { after, before }: EntityListSearch,
): PrismEntityListQuery["variables"] {
  return before === undefined
    ? { class: classId, first: PAGE_SIZE, after: after ?? null }
    : { class: classId, last: PAGE_SIZE, before };
}
