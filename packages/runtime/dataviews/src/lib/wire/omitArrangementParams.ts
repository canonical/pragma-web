import { ARRANGEMENT_QUERY_PATTERN } from "./constants.js";

/**
 * Parameters without any table's order or hidden columns, however spelled;
 * every other parameter stays as it was, in its place.
 */
export default function omitArrangementParams(
  params: URLSearchParams,
): URLSearchParams {
  return new URLSearchParams(
    [...params].filter(([key]) => !ARRANGEMENT_QUERY_PATTERN.test(key)),
  );
}
