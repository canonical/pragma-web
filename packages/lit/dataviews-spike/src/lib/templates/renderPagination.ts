import {
  isPlainClick,
  type PaginationView,
  QUERY_KEYS,
  readPagination,
} from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import type { RootScope } from "../context/rootContext.js";
import flag from "../directives/flag.js";

type Move = PaginationView["moves"]["first"];

const MOVES = ["first", "previous", "next", "last"] as const;

/** The pagination bar: ways to other pages, and two GET forms. */
export default function renderPagination(
  scope: RootScope,
  sizes?: readonly number[],
): unknown {
  const { messages, names, provider } = scope;
  const { navigateWindow } = provider.store.query;
  const view = readPagination(scope, sizes);
  const { forms, page, pageCountLabel, size } = view;

  const renderMove = ({ label, reachable, window, href }: Move): unknown =>
    reachable && href !== null
      ? html`<a
          href=${href}
          @click=${(event: MouseEvent) => {
            if (isPlainClick(event)) {
              event.preventDefault();
              navigateWindow(window);
            }
          }}
        >${label}</a>`
      : html`<button
          type="button"
          ?disabled=${!reachable}
          @click=${() => navigateWindow(window)}
        >${label}</button>`;
  const renderForm = (
    controls: unknown,
    carried: NonNullable<PaginationView["forms"]>["page"] | undefined,
    submit: string,
  ): unknown =>
    html`<form
      method=${ifDefined(carried === undefined ? undefined : "get")}
      @submit=${(event: Event) => event.preventDefault()}
    >
      ${controls}
      ${carried?.map(({ name, value }) => html`<input type="hidden" name=${name} value=${value} />`)}
      ${carried === undefined ? nothing : html`<button type="submit" class="submit">${submit}</button>`}
    </form>`;
  const renderOptions = (options: readonly number[], chosen: number) =>
    options.map(
      (option) =>
        html`<option value=${option} .selected=${flag(option === chosen)}>${option}</option>`,
    );
  const readChosen = (event: Event): number =>
    Number((event.target as HTMLSelectElement).value);

  return html`<nav class="ds data-table-pagination-bar" aria-label=${messages.pagination}>
    ${renderForm(
      html`<label for="page-size">${messages.rowsPerPage({ noun: names.noun })}</label>
      <select
        id="page-size"
        name=${QUERY_KEYS.size}
        @change=${(event: Event) => navigateWindow({ page: 1, size: readChosen(event), cursor: null })}
      >${renderOptions(view.sizeOptions, size)}</select>`,
      forms?.size,
      messages.submitPageSize,
    )}
    <span role="status">${view.summary}</span>
    ${renderForm(
      html`<select
        id="page"
        data-control="page"
        name=${QUERY_KEYS.page}
        aria-label=${messages.page}
        aria-describedby=${ifDefined(pageCountLabel === null ? undefined : "page-count")}
        @change=${(event: Event) => navigateWindow({ page: readChosen(event), cursor: null })}
      >${renderOptions(view.pageOptions, page)}</select>
      ${pageCountLabel === null ? nothing : html`<span id="page-count">${pageCountLabel}</span>`}`,
      forms?.page,
      messages.submitPage,
    )}
    <span class="navigation">${MOVES.map((name) => renderMove(view.moves[name]))}</span>
  </nav>`;
}
