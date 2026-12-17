import { html, LitElement, nothing, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { forceOf, identifies, matrix } from "./matrix.js";
import styles from "./styles.css?inline";
import type { GrammarEntity, GrammarTableProps, GrammarVerb } from "./types.js";

function field(label: string, value?: string | null) {
  return value ? html`<dt>${label}</dt><dd>${value}</dd>` : nothing;
}

/**
 * Read the actions that apply to each entity. Select a dot to inspect a pair.
 * Keys shown here describe the product being designed. They do not run commands.
 *
 * @slot - A hand-written summary or table, visible until data arrives.
 */
@customElement("desk-grammar-table")
export default class GrammarTable
  extends LitElement
  implements GrammarTableProps
{
  static styles = unsafeCSS(styles);
  @property({ attribute: false }) entities: readonly GrammarEntity[] = [];
  @property({ attribute: false }) verbs: readonly GrammarVerb[] = [];
  @property({ attribute: "hide-details", type: Boolean, reflect: true })
  hideDetails = false;
  @state() private query = "";
  @state() private force = "";
  @state() private choice?: { verb: string; entity?: string };

  private reset() {
    this.query = "";
    this.force = "";
    this.renderRoot.querySelector("input")?.focus();
  }

  // The matrix takes a single tab stop. On a sparse row prefer the nearest
  // available entity so that moving down never skips an entire verb.
  private move(event: KeyboardEvent) {
    const current = event.target;
    if (
      !(current instanceof HTMLButtonElement) ||
      event.altKey ||
      event.metaKey
    )
      return;
    const row = current.closest("tr");
    if (!row) return;
    const buttons = Array.from(row.querySelectorAll("button"));
    const index = buttons.indexOf(current);
    let next: HTMLButtonElement | undefined;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowLeft": {
        const rtl = getComputedStyle(this).direction === "rtl";
        next = buttons[index + ((event.key === "ArrowRight") !== rtl ? 1 : -1)];
        break;
      }
      case "ArrowDown":
      case "ArrowUp": {
        const other =
          event.key === "ArrowDown"
            ? row.nextElementSibling
            : row.previousElementSibling;
        const distance = (button: HTMLButtonElement) =>
          Math.abs(
            Number(button.dataset.column) - Number(current.dataset.column),
          );
        next = Array.from(other?.querySelectorAll("button") ?? []).sort(
          (a, b) => distance(a) - distance(b),
        )[0];
        break;
      }
      case "Home":
        next = buttons[0];
        break;
      case "End":
        next = buttons.at(-1);
        break;
      default:
        return;
    }
    event.preventDefault();
    next?.focus();
    next?.click();
  }

  private details(verb: GrammarVerb, entity?: GrammarEntity) {
    const names = this.entities
      .filter((item) => verb.on.some((target) => identifies(item, target)))
      .map((item) => item.name);
    const unknown = verb.on.filter(
      (target) => !this.entities.some((e) => identifies(e, target)),
    );
    return html`<aside part="detail" aria-label="Selection" aria-live="polite" aria-atomic="true">
      <h3>${verb.name}${entity ? html` · ${entity.name}` : nothing}</h3>
      ${verb.note ? html`<p>${verb.note}</p>` : nothing}
      <dl>
        ${field("Force", verb.force)}
        ${field("Register", verb.register)}
        ${verb.key ? html`<dt>Key</dt><dd><kbd>${verb.key}</kbd></dd>` : field("Access", verb.unbound)}
        ${field("Gesture", verb.gesture)}
        ${field("Hint", verb.hint)}
        ${field("Action in", verb.home)}
        ${field("Applies to", names.join(", "))}
        ${field("Unknown targets", unknown.join(", "))}
      </dl>
      ${
        entity && (entity.note || entity.glyph || entity.home || entity.vital)
          ? html`<h4>${entity.name}</h4>
        ${entity.note ? html`<p>${entity.note}</p>` : nothing}
        <dl>
          ${field("Sign", entity.glyph)}
          ${field("Carries", entity.vital)}
          ${field("Found in", entity.home)}
        </dl>`
          : nothing
      }
    </aside>`;
  }

  render() {
    if (
      !Array.isArray(this.entities) ||
      !this.entities.length ||
      this.entities.some((entity) => !entity?.name) ||
      !Array.isArray(this.verbs) ||
      !this.verbs.length ||
      this.verbs.some((verb) => !verb?.name || !Array.isArray(verb.on))
    )
      return html`<slot>Provide entities and verbs to explore their grammar.</slot>`;
    const registersOnly = this.verbs.every(
      (verb) => !verb.force && verb.register,
    );
    const forces = [...new Set(this.verbs.map(forceOf))];
    const force = forces.includes(this.force) ? this.force : "";
    const { rows, columns } = matrix(
      this.entities,
      this.verbs,
      this.query,
      force,
    );
    const ranks = new Map(forces.map((name, i) => [name, i]));
    rows.sort(
      (a, b) => ranks.get(forceOf(a.verb))! - ranks.get(forceOf(b.verb))!,
    );
    const chosen = this.choice;
    // Hosts may replace every object on refresh. Resolve the saved keys against
    // the visible data so the pressed cell and its detail still agree.
    const active =
      rows.find(({ verb }) => (verb.id ?? verb.name) === chosen?.verb) ??
      rows[0];
    const wholeVerb =
      chosen &&
      chosen.verb === (active?.verb.id ?? active?.verb.name) &&
      chosen.entity === undefined;
    const entity = wholeVerb
      ? undefined
      : (columns.find(
          (item) =>
            (item.id ?? item.name) === chosen?.entity &&
            active?.targets.has(item),
        ) ?? active?.targets.values().next().value);
    const control = (
      verb: GrammarVerb,
      column: number,
      target?: GrammarEntity,
    ) => {
      const selected = active?.verb === verb && entity === target;
      const label = target ? `${verb.name} · ${target.name}` : verb.name;
      return html`<button type="button" class="pick" data-column=${column}
        aria-label=${label} title=${label}
        aria-pressed=${String(selected)} tabindex=${selected ? 0 : -1}
        @click=${() => {
          this.choice = {
            verb: verb.id ?? verb.name,
            entity: target?.id ?? target?.name,
          };
        }}>
        ${target ? html`<span aria-hidden="true">●</span>` : verb.name}
      </button>`;
    };
    return html`<div part="controls">
      <label>Search <input type="search" placeholder="Entity, verb or key" .value=${this.query}
        @input=${(event: Event) => {
          this.query = (event.target as HTMLInputElement).value;
        }}></label>
      <label>${registersOnly ? "Register" : "Force"} <select @change=${(
        event: Event,
      ) => {
        this.force = (event.target as HTMLSelectElement).value;
      }}>
        <option value="" .selected=${!force}>${registersOnly ? "All registers" : "All forces"}</option>
        ${forces.map((name) => html`<option value=${name} .selected=${name === force}>${name}</option>`)}
      </select></label>
      <button type="button" class="reset" @click=${this.reset}>Reset</button>
      <button type="button" class="details-toggle" aria-pressed=${!this.hideDetails} @click=${() => {
        this.hideDetails = !this.hideDetails;
      }}>Details</button>
      <span role="status">${rows.length} of ${this.verbs.length} ${this.verbs.length === 1 ? "verb" : "verbs"}</span>
    </div>
    ${
      !active
        ? html`<p>No matches. Change the search or reset the filters.</p>`
        : html`
      <p class="guide" id="guide">${columns.length ? "Select a verb to trace all its entities, or a dot to inspect one pair. Use the arrow keys to move." : "Select a verb to inspect it."}</p>
      <div part="body">
        <div part="scroll">
          <table aria-label="Verbs by entity" aria-describedby="guide">
            <thead><tr><th scope="col">Verb</th>
            ${columns.map((e) => html`<th scope="col" data-name=${e.name} class=${entity === e || (wholeVerb && active.targets.has(e)) ? "active" : ""}><span>${e.name}</span></th>`)}
            </tr></thead>
            <tbody @keydown=${this.move}>
            ${rows.map(
              (
                { verb },
                i,
              ) => html`<tr class=${i === 0 || forceOf(verb) !== forceOf(rows[i - 1].verb) ? "group-start" : ""} data-whole=${wholeVerb && verb === active.verb}>
              <th scope="row" class=${verb === active.verb ? "active" : ""}>
                <small class="force">${forceOf(verb)}</small>
                ${control(verb, -1)}
                ${verb.key ? html`<kbd>${verb.key}</kbd>` : nothing}
              </th>
              ${columns.map((e, col) => html`<td>${rows[i].targets.has(e) ? control(verb, col, e) : nothing}</td>`)}
            </tr>`,
            )}
            </tbody>
          </table>
        </div>
        ${this.hideDetails ? nothing : this.details(active.verb, entity)}
      </div>`
    }
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "desk-grammar-table": GrammarTable;
  }
}
