import type { BindingContext } from "../machine/index.js";
import type { ResultWindow } from "../query/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { listHiddenFields, QUERY_KEYS } from "../wire/index.js";
import { DEFAULT_PAGE_SIZES } from "./constants.js";
import resolvePagination from "./resolvePagination.js";
import type { PaginationView } from "./types.js";

/**
 * Everything a pagination bar shows, from the query and the answer as they
 * stand. The summary is empty while the rows on screen answer an earlier
 * query, and names the rows, not only their count, so a page change is
 * announced. A page past the last is offered after the real ones, so a
 * select can show it.
 *
 * @note Impure: reads the provider's state and its navigation adapter. Read
 * it again when the query's or the result's state moves, or `watchDestinations`
 * ticks.
 *
 * @param context - The provider, and the root's words and names.
 * @param sizes - The page sizes to offer.
 * @returns What the bar shows.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function readPagination<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  {
    provider,
    messages,
    names: { noun },
  }: Pick<BindingContext<TFields, TRow>, "provider" | "messages" | "names">,
  sizes: readonly number[] = DEFAULT_PAGE_SIZES,
): PaginationView {
  const { query: group, result } = provider.store;
  const query = group.state.get();
  const facts = resolvePagination(
    query,
    result.state.get(),
    provider.capabilities.pagination,
    sizes,
  );
  const { page, pages, size, shown, total } = facts;
  const spell = (moved: Partial<ResultWindow>): string | null =>
    group.spellHref({
      slice: query.slice,
      window: { ...query.window, ...moved },
    });
  const move = (
    label: string,
    reachable: boolean,
    window: Pick<ResultWindow, "page" | "cursor">,
  ) => ({ label, reachable, window, href: spell(window) });
  // Without a count, the page itself is the last one known.
  const last = pages ?? page;
  const here = spell({});
  return {
    summary:
      shown === null
        ? ""
        : messages.rowsShown({
            first: (page - 1) * size + 1,
            shown,
            total,
            noun,
          }),
    page,
    pageCountLabel: pages === null ? null : messages.pageCount(pages),
    pageOptions: [
      ...Array.from({ length: last }, (_unused, at) => at + 1),
      ...(page > last ? [page] : []),
    ],
    size,
    sizeOptions: facts.sizes,
    // A token goes with the page it addresses: an offset source hands none
    // back, so it moves by number alone.
    moves: {
      first: move(messages.goToFirstPage, page > 1, { page: 1, cursor: null }),
      previous: move(messages.goToPreviousPage, page > 1, {
        page: facts.back,
        cursor: facts.backCursor,
      }),
      next: move(messages.goToNextPage, facts.hasNext, {
        page: page + 1,
        cursor: facts.nextCursor,
      }),
      last: move(messages.goToLastPage, pages !== null && page !== pages, {
        page: last,
        cursor: null,
      }),
    },
    forms:
      here === null
        ? null
        : {
            page: listHiddenFields(spell({ cursor: null }), [QUERY_KEYS.page]),
            // A new size is a new window, so the old page cannot survive it.
            size: listHiddenFields(here, [
              QUERY_KEYS.page,
              QUERY_KEYS.size,
              QUERY_KEYS.cursor,
            ]),
          },
  };
}
