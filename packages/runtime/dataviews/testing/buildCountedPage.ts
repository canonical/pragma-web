import type { SourcePage } from "../src/lib/result/index.js";
import buildPage from "./buildPage.js";
import countExactly from "./countExactly.js";

/**
 * A page that counts so many records, and the pools they are in, without a
 * row.
 *
 * @param matched - How many records match.
 * @param pools - The values the `pool` facet counts, or null for no facet.
 * @returns The page.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function buildCountedPage(
  matched: number,
  pools: readonly string[] | null = null,
): SourcePage<{ readonly id: string }> {
  const count = countExactly(matched);
  return {
    ...buildPage([]),
    counts: { pageable: count, matched: count },
    facets:
      pools === null
        ? {}
        : {
            pool: {
              kind: "values",
              values: pools.map((value) => ({ value, count: countExactly(1) })),
            },
          },
  };
}
