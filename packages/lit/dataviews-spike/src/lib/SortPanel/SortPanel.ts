import { createSortPanel } from "@canonical/dataviews-core/bindings";
import { html, nothing } from "lit";
import { customElement } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import MachineController from "../controllers/MachineController.js";
import ProviderElement from "../ProviderElement.js";

const NO_CONFIG = {};

/** The reader's ordering as a list: each term moved or removed. */
@customElement("ds-data-views-sort-panel")
export default class SortPanel extends ProviderElement {
  private readonly panel = new MachineController(
    this,
    (scope) => createSortPanel(scope),
    { scope: () => this.scope, config: () => NO_CONFIG },
  );

  override render(): unknown {
    const { hydrated, scope } = this;
    const panel = this.panel.machine;
    if (scope === undefined || panel === undefined) {
      return undefined;
    }
    const { messages, names } = scope;
    const { stated, summary } = panel.state.get();
    const renderTerm = (
      { field, direction }: (typeof stated)[number],
      at: number,
    ): unknown => {
      const termId = `term-${field}`;
      const actions = [
        {
          id: "up",
          text: messages.moveSortTermUp,
          change: { kind: "move", field, offset: -1 },
          disabled: at === 0,
        },
        {
          id: "down",
          text: messages.moveSortTermDown,
          change: { kind: "move", field, offset: 1 },
          disabled: at === stated.length - 1,
        },
        {
          id: "remove",
          text: messages.removeSortTerm,
          change: { kind: "remove", field },
          disabled: false,
        },
      ] as const;
      return html`<li>
        <span id=${termId}>${messages.sortTerm({ name: names.readFieldLabel(field), direction })}</span>
        ${actions.map(({ id, text, change, disabled }) => {
          const control = `${field}:${id}`;
          if (hydrated) {
            return html`<button
              type="button"
              data-control=${control}
              aria-describedby=${termId}
              ?disabled=${disabled}
              @click=${() => panel.change(change)}
            >${text}</button>`;
          }
          const href = disabled ? null : panel.spellHref(change);
          return href === null
            ? nothing
            : html`<a
                data-control=${control}
                href=${href}
                aria-describedby=${termId}
              >${text}</a>`;
        })}
      </li>`;
    };
    // The panel itself takes focus only when the last term leaves.
    return html`<section data-control="panel" tabindex="-1" aria-label=${messages.sortPanel}>
      ${
        stated.length === 0
          ? html`<p>${summary}</p>`
          : html`<ol>${repeat(stated, ({ field }) => field, renderTerm)}</ol>`
      }
    </section>`;
  }
}
