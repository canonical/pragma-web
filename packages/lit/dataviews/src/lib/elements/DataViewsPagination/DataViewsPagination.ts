import {
  type PaginationView,
  QUERY_KEYS,
  readPagination,
} from "@canonical/dataviews-core/bindings";
import {
  html,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import followDestinations from "../../common/controllers/followDestinations.js";
import PartElement from "../../common/elements/PartElement.js";
import interceptSubmit from "../../common/forms/interceptSubmit.js";
import renderHiddenFields from "../../common/forms/renderHiddenFields.js";
import renderSubmit from "../../common/forms/renderSubmit.js";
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
 * `import "@canonical/dataviews-lit/DataViewsPagination";`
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

  /**
   * The navigation's accessible name; the messages' `pagination` by default.
   * Attribute `label`.
   */
  @property()
  label: string | undefined;

  /**
   * The page sizes offered; 50, 75 and 100 by default. The applied size is
   * always among them, so the select never misreports the window it describes.
   * Property only.
   */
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

  constructor() {
    super();
    followDestinations(this, () => this.scope?.provider);
  }

  /**
   * The control that had the focus as a drawing started, where the drawing
   * may take it away, and the select that then takes the focus over.
   */
  private followed:
    | { readonly control: Element; readonly heir: HTMLElement | null }
    | undefined;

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
        <div class="navigation">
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

  /**
   * Read before the drawing: some browsers take the focus from a control at
   * once as it is disabled or removed, and one removed has no form left.
   */
  protected override update(changed: PropertyValues): void {
    const control = this.shadowRoot?.activeElement ?? null;
    this.followed =
      control === null ? undefined : { control, heir: this.findHeir(control) };
    super.update(changed);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const { followed } = this;
    this.followed = undefined;
    if (
      followed !== undefined &&
      (!followed.control.isConnected ||
        followed.control.matches(":disabled, [data-hydrated] .submit"))
    ) {
      followed.heir?.focus();
    }
  }

  /**
   * What takes the focus over from a control a drawing takes away: the page
   * select from a way to another page, which may become unavailable, and its
   * form's select from a submit, which the shared stylesheet hides once
   * scripts run. Any other control stays, and has none.
   */
  private findHeir(control: Element): HTMLElement | null {
    if (control.closest(".navigation") !== null) {
      return this.renderRoot.querySelector<HTMLElement>("#page");
    }
    return control.matches(".submit")
      ? (control.closest("form")?.querySelector("select") ?? null)
      : null;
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
      ${content}${renderHiddenFields(hidden)}${
        linked ? renderSubmit(submit) : nothing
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
