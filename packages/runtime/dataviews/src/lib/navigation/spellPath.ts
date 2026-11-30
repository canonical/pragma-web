/**
 * A path with these parameters as its query: the path alone when there are
 * none, so an empty query leaves a clean address.
 */
export default function spellPath(
  pathname: string,
  params: URLSearchParams,
): string {
  const search = params.toString();
  return search === "" ? pathname : `${pathname}?${search}`;
}
