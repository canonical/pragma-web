import type { SortTerm } from "@canonical/dataviews-core";
import {
  createSortPanel,
  type SortChange,
  type SortPanel,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult, unsafeCSS } from "lit";
import { property } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import type { RootValue } from "../../common/context/types.js";
import FocusWatchController from "../../common/controllers/FocusWatchController.js";
import MachineController from "../../common/controllers/MachineController.js";
import RootedElement from "../../common/elements/RootedElement.js";
import { BASE, BUTTON, LAYERS } from "../../common/styles/constants.js";
import renderButton from "../../common/templates/renderButton.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsSortPanelProps } from "./types.js";

const componentCssClassName = "ds data-views-sort-panel";

/** The panel's machine takes no configuration: one identity for none. */
const NO_CONFIG = {};

/**
 * The sort panel: every term the rows are ordered by, in order, each moved
 * up, moved down or removed. Before scripts run each change is a link to the
 * ordering it leads to, where the navigation spells an address. With no term
 * of the reader's it says what orders the rows instead.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws.
 *
 * `import "@canonical/dataviews-lit/DataViewsSortPanel";`
 *
 * @implements ds:apps.subcomponent.data_views-sort_panel
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsSortPanel
  extends RootedElement
  implements DataViewsSortPanelProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    unsafeCSS(hostSheet),
  ];

  /**
   * The panel's accessible name; the messages' `sortPanel` by default.
   * Attribute `label`.
   */
  @property()
  label: string | undefined;

  private readonly panel = new MachineController(
    this,
    (scope: RootValue): SortPanel => createSortPanel(scope),
    {
      scope: () => this.scope,
      config: () => NO_CONFIG,
      part: () => this.innerRoot,
      isScripted: () => this.scripted,
    },
  );

  constructor() {
    super();
    new FocusWatchController(this, () => this.innerRoot, {
      arrive: (id) => this.panel.machine?.arrive(id),
      leave: () => this.panel.machine?.leave(),
    });
  }

  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    const { machine } = this.panel;
    if (scope === undefined || machine === undefined) {
      return nothing;
    }
    const { stated, summary } = machine.state.get();
    // The panel itself takes focus only when the last term leaves.
    return html`<section
      data-control="panel"
      tabindex="-1"
      class=${componentCssClassName}
      aria-label=${this.label ?? scope.messages.sortPanel}
    >${
      stated.length === 0
        ? html`<p>${summary}</p>`
        : html`<ol>${repeat(
            stated,
            // By field: a moved term keeps its controls, and the focus on them.
            ({ field }) => field,
            (term, at) =>
              this.renderTerm(scope, machine, term, at, stated.length),
          )}</ol>`
    }</section>`;
  }

  /** One term: its name, and the three changes it takes. */
  private renderTerm(
    { messages, names }: RootValue,
    machine: SortPanel,
    { field, direction }: SortTerm,
    at: number,
    count: number,
  ): TemplateResult {
    const termId = `term-${at}`;
    const actions: readonly {
      readonly action: string;
      readonly text: string;
      readonly change: SortChange;
      readonly isOffered: boolean;
    }[] = [
      {
        action: "up",
        text: messages.moveSortTermUp,
        change: { kind: "move", field, offset: -1 },
        isOffered: at > 0,
      },
      {
        action: "down",
        text: messages.moveSortTermDown,
        change: { kind: "move", field, offset: 1 },
        isOffered: at < count - 1,
      },
      {
        action: "remove",
        text: messages.removeSortTerm,
        change: { kind: "remove", field },
        isOffered: true,
      },
    ];
    return html`<li
      ><span id=${termId}
        >${messages.sortTerm({
          name: names.readFieldLabel(field),
          direction,
        })}</span
      >${actions.map(({ action, text, change, isOffered }) => {
        const control = `${field}:${action}`;
        const removal = action === "remove" ? "remove" : undefined;
        if (this.scripted) {
          return renderButton({
            importance: "tertiary",
            label: text,
            className: removal,
            control,
            describedBy: termId,
            disabled: !isOffered,
            onClick: () => machine.change(change),
          });
        }
        // Where the ordering leads without scripts, from its first page;
        // none where there is no address to lead to.
        const destination = isOffered ? machine.spellHref(change) : null;
        return destination === null
          ? nothing
          : html`<a
              href=${destination}
              class=${removal ?? nothing}
              data-control=${control}
              aria-describedby=${termId}
              >${text}</a
            >`;
      })}</li
    >`;
  }
}

customElements.define("ds-data-views-sort-panel", DataViewsSortPanel);
