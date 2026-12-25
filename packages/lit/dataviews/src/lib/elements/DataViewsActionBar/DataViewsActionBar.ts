import type { SelectionState } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult, unsafeCSS } from "lit";
import { property } from "lit/decorators.js";
import FocusReturnController from "../../common/controllers/FocusReturnController.js";
import RootedElement from "../../common/elements/RootedElement.js";
import {
  BASE,
  BUTTON,
  DATA_VIEWS_ACTION_BAR,
  ICON,
  ICON_BUTTON,
  LAYERS,
  TOOLTIP,
} from "../../common/styles/constants.js";
import renderIconButton from "../../common/templates/renderIconButton.js";
import renderTooltip from "../../common/tooltip/renderTooltip.js";
import TooltipController from "../../common/tooltip/TooltipController.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsActionBarProps } from "./types.js";

/**
 * `contrasted` is the design system's contrasted surface: it sets the
 * surface channel the stylesheet reads, so the bar needs no colour of its
 * own.
 */
const componentCssClassName = "ds data-table-action-bar contrasted";

/**
 * The slot whose content stands in for the count. The template spells the name
 * itself, where the docs data reads it.
 */
const INDICATOR = "indicator";

/** The id of the tooltip that describes the deselect button. */
const DESELECT_TOOLTIP = "deselect";

/** How many rows are selected, across pages. */
const countSelected = ({ ids }: SelectionState): number => ids.size;

/**
 * When one or more records are selected, the action bar appears at the bottom
 * of the view, with the bulk actions defined for that view and a deselect
 * button on the far right. It also shows the number of selected items, such as
 * "5 items selected". Use it to delete, export or tag several records at once.
 *
 * The action bar: how many rows are selected, and the actions over them. Slot
 * `actions`: the actions. Slot `indicator`: what stands in for the count. It
 * reads the root's selection across pages, and hands the focus back to where
 * it came from when it leaves.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws.
 *
 * `import "@canonical/dataviews-lit/DataViewsActionBar";`
 *
 * @slot indicator - The selection indicator, in place of the count of selected
 * rows: a menu that opens the selection, say. It announces itself. The
 * attribute `hide-count` shows none.
 * @slot actions - The actions that apply to the selection. Each reads the
 * selection from the provider when it is pressed, so the bar takes no second
 * copy of it.
 *
 * @implements ds:apps.subcomponent.data_table-action_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsActionBar
  extends RootedElement
  implements DataViewsActionBarProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    ICON,
    ICON_BUTTON,
    TOOLTIP,
    DATA_VIEWS_ACTION_BAR,
    unsafeCSS(hostSheet),
  ];

  /**
   * The group's accessible name; the messages' `actionBar` by default.
   * Attribute `label`.
   */
  @property()
  label: string | undefined;

  /** Shows no count of the selected rows. Attribute `hide-count`, reflected. */
  @property({ type: Boolean, attribute: "hide-count", reflect: true })
  hideCount = false;

  private readonly count = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.selection.state,
    { select: countSelected },
  );
  private readonly tooltips = new TooltipController(this);

  constructor() {
    super();
    new FocusReturnController(this, () => this.innerRoot);
  }

  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    const count = this.count.value;
    if (scope === undefined || count === undefined || count === 0) {
      return nothing;
    }
    const { messages, names, provider } = scope;
    const facts = { count, noun: names.noun };
    const deselect = messages.clearSelection(facts);
    const button = renderIconButton({
      icon: "close",
      className: "deselect",
      label: deselect,
      control: "deselect",
      // A tooltip needs scripts: a server's page has the button alone.
      describedBy: this.scripted ? DESELECT_TOOLTIP : undefined,
      onClick: () => provider.store.selection.clear(),
    });
    const tooltip = this.scripted
      ? renderTooltip(this.tooltips, {
          id: DESELECT_TOOLTIP,
          message: deselect,
          target: button,
        })
      : undefined;
    return html`<fieldset
        class=${componentCssClassName}
        aria-label=${this.label ?? messages.actionBar}
      >${
        this.hideCount || this.hasIndicator()
          ? nothing
          : html`<span role="status" class="indicator"
              >${messages.rowsSelected(facts)}</span
            >`
      }<slot name="indicator" @slotchange=${this.redraw}></slot
        ><slot name="actions"></slot>${tooltip?.area ?? button}</fieldset
      >${tooltip?.message ?? nothing}`;
  }

  /**
   * Whether the page gave the bar an indicator of its own. A server does not
   * see what stands in a slot, and neither does the drawing that takes over
   * its page: there `hide-count` alone leaves the count out.
   */
  private hasIndicator(): boolean {
    return (
      this.scripted && [...this.children].some(({ slot }) => slot === INDICATOR)
    );
  }

  private readonly redraw = (): void => {
    this.requestUpdate();
  };
}

customElements.define("ds-data-views-action-bar", DataViewsActionBar);
