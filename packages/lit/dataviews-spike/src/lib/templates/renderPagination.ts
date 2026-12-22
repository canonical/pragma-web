import type {
  DataViewsMessages,
  DataViewsState,
  ResultWindow,
} from "@canonical/dataviews-core";
import {
  QUERY_KEYS,
  readProviderHost,
  resolvePagination,
} from "@canonical/dataviews-core/bindings";
import { html } from "lit";
import type { AnyProvider } from "../context/rootContext.js";
import flag from "../directives/flag.js";
import { isPlainClick } from "../utils/index.js";
import renderHiddenFields from "./renderHiddenFields.js";

export type PaginationView = {
  readonly provider: AnyProvider;
  readonly state: DataViewsState;
  readonly sizes: readonly number[];
  readonly messages: DataViewsMessages;
};

/** The pagination bar: links to pages, and a GET form for the page size. */
export default function renderPagination(view: PaginationView): unknown {
  const { messages, provider, state } = view;
  const facts = resolvePagination(
    state,
    provider.capabilities.pagination,
    view.sizes,
  );
  const { page, pages, shown, size, total } = facts;
  const { spellQuery } = readProviderHost(provider);
  const spell = (moved: Partial<ResultWindow>): URLSearchParams | null =>
    spellQuery({ slice: state.slice, window: { ...state.window, ...moved } });

  const renderLink = (
    label: string,
    destination: number,
    reachable: boolean,
  ): unknown => {
    const params = spell({ page: destination, cursor: null });
    // An unreachable page keeps its place without a destination.
    return reachable && params !== null
      ? html`<a
          href=${`?${params}`}
          @click=${(event: MouseEvent) => {
            if (isPlainClick(event)) {
              event.preventDefault();
              provider.navigateWindow({ page: destination, cursor: null });
            }
          }}
        >${label}</a>`
      : html`<a role="link" aria-disabled="true">${label}</a>`;
  };

  return html`<nav class="ds data-table-pagination-bar" aria-label=${messages.pagination}>
    <form method="get" @submit=${(event: Event) => event.preventDefault()}>
      <label for="page-size">${messages.rowsPerPage}</label>
      <select
        id="page-size"
        name=${QUERY_KEYS.size}
        @change=${(event: Event) =>
          provider.navigateWindow({
            page: 1,
            size: Number((event.target as HTMLSelectElement).value),
            cursor: null,
          })}
      >
        ${facts.sizes.map((option) => html`<option value=${option} .selected=${flag(option === size)}>${option}</option>`)}
      </select>
      ${renderHiddenFields(spell({}), [QUERY_KEYS.page, QUERY_KEYS.size, QUERY_KEYS.cursor])}
      <button type="submit" class="submit">${messages.submitPageSize}</button>
    </form>
    <span role="status">${
      shown === null
        ? ""
        : messages.rowsShown({ first: (page - 1) * size + 1, shown, total })
    }</span>
    ${renderLink(messages.goToFirstPage, 1, page > 1)}
    ${renderLink(messages.goToPreviousPage, facts.back, page > 1)}
    ${renderLink(messages.goToNextPage, page + 1, facts.hasNext)}
    ${renderLink(messages.goToLastPage, pages ?? page, pages !== null && page !== pages)}
  </nav>`;
}
