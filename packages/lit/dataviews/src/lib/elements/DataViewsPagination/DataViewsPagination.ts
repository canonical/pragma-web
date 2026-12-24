import {
  type PaginationView,
  QUERY_KEYS,
  readPagination,
  watchDestinations,
} from "@canonical/dataviews-core/bindings";
import {
  html,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import PartElement from "../../common/elements/PartElement.js";
import {
  BASE,
  BUTTON,
  ICON,
  ICON_BUTTON,
  INPUT_FRAME,
  LAYERS,
  PAGE_CONTROL,
  PAGINATION_BAR,
  SELECT_INPUT,
} from "../../common/styles/constants.js";
import renderFlag from "../../common/templates/renderFlag.js";
import renderIcon from "../../common/templates/renderIcon.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import renderPageControl from "./common/renderPageControl.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsPaginationProps } from "./types.js";

const componentCssClassName = "ds data-table-pagination-bar";

/** The ways to another page, in drawn order, each with its icon. */
const MOVES = [
  { name: "first", icon: "skip-to-start" },
  { name: "previous", icon: "chevron-left" },
  { name: "next", icon: "chevron-right" },
  { name: "last", icon: "skip-to-end" },
] as const;

type HiddenFields = NonNullable<PaginationView["forms"]>["page"];

/** A form's own submission is the page's before scripts run, never after. */
const interceptSubmit = (event: Event): void => {
  event.preventDefault();
};

const readChosen = (event: Event): number =>
  Number((event.target as HTMLSelectElement).value);

/**
 * The pagination bar is anchored to the bottom of the view and lets users move
 * between pages of records. It supports offset and keyset pagination, chosen by
 * the backend's pagination model, with shared controls that differ in what they
 * expose. Use it for machine inventories, order lists and logs too large to
 * load at once.
 *
 * The pagination: the page shown, the pages beside it and the page sizes. It is
 * placed beside the table, not in it.
 *
 * @implements ds:apps.subcomponent.data_table-pagination_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsPagination
  extends PartElement
  implements DataViewsPaginationProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    ICON,
    INPUT_FRAME,
    SELECT_INPUT,
    PAGE_CONTROL,
    PAGINATION_BAR,
    ICON_BUTTON,
    unsafeCSS(hostSheet),
  ];

  @property()
  label: string | undefined;

  @property({ attribute: false })
  sizes: readonly number[] | undefined;

  // What the core reads the bar from: it is drawn again when any of the
  // three moves, the address's other parameters included.
  private readonly query = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.query.state,
  );
  private readonly result = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.result.state,
  );
  private readonly destinations = new DataViewsValueController(this, () =>
    this.readDestinations(),
  );
  private watched:
    | {
        readonly provider: unknown;
        readonly channel: ReturnType<typeof watchDestinations>;
      }
    | undefined;
  /** The way to another page that has the focus, which a drawing may disable. */
  private followed: HTMLElement | null = null;

  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    if (scope === undefined) {
      return nothing;
    }
    const { messages, names, provider } = scope;
    const { navigateWindow } = provider.store.query;
    const view = readPagination(scope, this.sizes);
    const { forms, moves, page, pageCountLabel, size } = view;
    // The GET forms need an address; without one, scripts alone page.
    const linked = forms !== null;
    return html`<nav
      class=${`${componentCssClassName} dense`}
      aria-label=${this.label ?? messages.pagination}
      data-hydrated=${this.scripted ? "" : nothing}
    >
      <div class="sizing">
        ${this.renderForm({
          name: "page-size",
          linked,
          content: html`<label for="size"
              >${messages.rowsPerPage({ noun: names.noun })}</label
            >${this.renderSelect({
              id: "size",
              name: linked ? QUERY_KEYS.size : undefined,
              chosen: size,
              options: view.sizeOptions,
              // A new page size is a new window: the old page number counted
              // rows of another size.
              onChange: (event) =>
                navigateWindow({
                  page: 1,
                  size: readChosen(event),
                  cursor: null,
                }),
            })}`,
          hidden: forms?.size,
          submit: messages.submitPageSize,
        })}
        <span class="divider"></span>
        <span role="status" class="summary">${view.summary}</span>
      </div>
      <div class="paging">
        ${this.renderForm({
          name: "page",
          linked,
          content: html`${this.renderSelect({
            id: "page",
            name: linked ? QUERY_KEYS.page : undefined,
            label: messages.page,
            describedBy: pageCountLabel === null ? undefined : "total",
            chosen: page,
            options: view.pageOptions,
            onChange: (event) =>
              navigateWindow({ page: readChosen(event), cursor: null }),
          })}${
            pageCountLabel === null
              ? nothing
              : html`<span id="total" class="total">${pageCountLabel}</span>`
          }`,
          hidden: forms?.page,
          submit: messages.submitPage,
        })}
        <span class="divider"></span>
        <div
          class="navigation"
          @focusin=${this.follow}
          @focusout=${this.unfollow}
        >
          ${MOVES.map(({ name, icon }) => {
            const { label, reachable, window, href } = moves[name];
            return renderPageControl({
              name,
              icon,
              label,
              destination: href,
              reachable,
              onNavigate: () => navigateWindow(window),
            });
          })}
        </div>
      </div>
    </nav>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const control = this.followed;
    if (
      control !== null &&
      (!control.isConnected || control.matches(":disabled"))
    ) {
      // A way that became unavailable under the focus hands it to the page
      // select.
      this.followed = null;
      this.renderRoot.querySelector<HTMLElement>("#page")?.focus();
    }
  }

  private readonly follow = (event: FocusEvent): void => {
    this.followed = event.target as HTMLElement;
  };

  private readonly unfollow = (): void => {
    this.followed = null;
  };

  private readDestinations() {
    const provider = this.scope?.provider;
    if (provider === undefined) {
      return undefined;
    }
    if (this.watched?.provider !== provider) {
      this.watched = { provider, channel: watchDestinations(provider) };
    }
    return this.watched.channel;
  }

  /** One of the bar's forms: a GET form where it leads anywhere. */
  private renderForm({
    name,
    linked,
    content,
    hidden = [],
    submit,
  }: {
    readonly name: string;
    readonly linked: boolean;
    readonly content: TemplateResult;
    readonly hidden: HiddenFields | undefined;
    readonly submit: string;
  }): TemplateResult {
    return html`<form
      method=${linked ? "get" : nothing}
      class=${linked ? name : `${name} scripted`}
      @submit=${interceptSubmit}
    >
      ${content}${hidden.map(
        (field) =>
          html`<input type="hidden" name=${field.name} value=${field.value} />`,
      )}${
        linked
          ? html`<button type="submit" class="ds button secondary submit"
              ><span class="label">${submit}</span></button
            >`
          : nothing
      }
    </form>`;
  }

  /** The design system's SelectInput, as markup. */
  private renderSelect({
    id,
    name,
    label,
    describedBy,
    chosen,
    options,
    onChange,
  }: {
    readonly id: string;
    readonly name: string | undefined;
    readonly label?: string | undefined;
    readonly describedBy?: string | undefined;
    readonly chosen: number;
    readonly options: readonly number[];
    readonly onChange: (event: Event) => void;
  }): TemplateResult {
    return html`<div class="ds input select chrome">
      <select
        id=${id}
        class="p"
        name=${name ?? nothing}
        aria-label=${label ?? nothing}
        aria-describedby=${describedBy ?? nothing}
        @change=${onChange}
      >
        ${options.map(
          (option) =>
            html`<option
              value=${option}
              .selected=${renderFlag(option === chosen)}
            >${option}</option>`,
        )}
      </select>
      ${renderIcon("chevron-down", { className: "chevron" })}
    </div>`;
  }
}

customElements.define("ds-data-views-pagination", DataViewsPagination);
