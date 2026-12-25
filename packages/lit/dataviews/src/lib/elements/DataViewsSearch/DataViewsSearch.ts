import type { QueryState } from "@canonical/dataviews-core";
import {
  hasDestinations,
  listHiddenFields,
  QUERY_KEYS,
  type QueryDestination,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult, unsafeCSS } from "lit";
import { property } from "lit/decorators.js";
import followDestinations from "../../common/controllers/followDestinations.js";
import RootedElement from "../../common/elements/RootedElement.js";
import interceptSubmit from "../../common/forms/interceptSubmit.js";
import renderHiddenFields from "../../common/forms/renderHiddenFields.js";
import renderSubmit from "../../common/forms/renderSubmit.js";
import renderValue from "../../common/forms/renderValue.js";
import {
  ASSISTIVE_TEXT,
  BASE,
  BUTTON,
  DATA_VIEWS_SEARCH,
  LAYERS,
} from "../../common/styles/constants.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsSearchProps } from "./types.js";

const componentCssClassName = "ds data-views-search";

/** What the form's own input submits. */
const OWN_KEYS: readonly string[] = [QUERY_KEYS.search];

/**
 * The destination a submission reaches: the applied query less the search
 * the input submits itself, from the first page.
 */
const readDestination = ({ slice, window }: QueryState): QueryDestination => ({
  slice: { ...slice, search: null },
  window: { ...window, page: 1, cursor: null },
});

/**
 * The search component serves as the entry point to a search experience,
 * allowing users to quickly find and access content by specifying a word or
 * phrase rather than manually navigating through an interface. It is almost
 * always used in conjunction with other components that enrich the search
 * experience and display results. Search is well-suited for documentation
 * sites, dashboards, and marketing websites where users need to locate specific
 * items efficiently. Use this component when users would benefit from a faster
 * alternative to manually browsing and scrolling through content.
 *
 * The search: one input over the fields the source searches. Each edit
 * applies as it is typed; before scripts run it is a GET form, which waits
 * for scripts where the navigation spells no address.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws. Over a source that declares no search it throws when it
 * draws.
 *
 * `import "@canonical/dataviews-lit/DataViewsSearch";`
 *
 * @implements ds:global.subcomponent.search_input
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsSearch
  extends RootedElement
  implements DataViewsSearchProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    DATA_VIEWS_SEARCH,
    ASSISTIVE_TEXT,
    unsafeCSS(hostSheet),
  ];

  /**
   * The input's visible label, which names the search; the messages' `search`
   * by default. Attribute `label`.
   */
  @property()
  label: string | undefined;

  /**
   * What the empty input shows: its own `placeholder`, which the page cannot
   * reach. Attribute `placeholder`.
   */
  @property()
  placeholder: string | undefined;

  /**
   * What the browser may fill in: the input's own `autocomplete`, which the
   * page cannot reach. Attribute `autocomplete`.
   */
  @property()
  autocomplete: string | undefined;

  /**
   * A hint tied to the input for assistive technology, which an id of the
   * page's does not reach. Attribute `description`.
   */
  @property()
  description: string | undefined;

  // The input shows the applied search, and the form carries what else the
  // address holds: drawn again when the query or the address moves.
  private readonly query = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.query.state,
  );

  constructor() {
    super();
    followDestinations(this, () => this.scope?.provider);
  }

  /**
   * @throws Where the root's source declares no search.
   */
  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    const state = this.query.value;
    if (scope === undefined || state === undefined) {
      return nothing;
    }
    const { messages, provider } = scope;
    if (provider.capabilities.search === null) {
      throw new Error(
        `<${this.localName}> requires a source that declares search; this provider's declares none`,
      );
    }
    const { query } = provider.store;
    const { description } = this;
    // The GET form needs an address; without one, scripts alone search.
    const linked = hasDestinations(provider);
    return html`<search
      ><form
        method=${linked ? "get" : nothing}
        class=${linked ? componentCssClassName : `${componentCssClassName} scripted`}
        @submit=${interceptSubmit}
      >
        <label for="input" class="label">${this.label ?? messages.search}</label>
        <input
          id="input"
          class="input"
          type="search"
          name=${linked ? QUERY_KEYS.search : nothing}
          placeholder=${this.placeholder ?? nothing}
          autocomplete=${this.autocomplete ?? nothing}
          aria-describedby=${description === undefined ? nothing : "description"}
          .value=${renderValue(state.slice.search ?? "")}
          @input=${this.apply}
        />${
          description === undefined
            ? nothing
            : html`<span id="description" class="ds assistive-text"
                >${description}</span
              >`
        }${
          linked
            ? html`${renderHiddenFields(
                listHiddenFields(
                  query.spellHref(readDestination(state)),
                  OWN_KEYS,
                ),
              )}${renderSubmit(messages.submitSearch)}`
            : nothing
        }
      </form></search
    >`;
  }

  private readonly apply = (event: Event): void => {
    this.scope?.provider.store.query.setSearch(
      (event.target as HTMLInputElement).value,
    );
  };
}

customElements.define("ds-data-views-search", DataViewsSearch);
