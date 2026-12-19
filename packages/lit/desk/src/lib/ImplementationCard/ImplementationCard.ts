import { html, LitElement, nothing, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import styles from "./styles.css?inline";
import type {
  ImplementationCard as Card,
  Entry,
  FieldValue,
  ImplementationCardProps,
} from "./types.js";

/** The headings of the fields the element knows. A page may replace any of them. */
const defaults: Readonly<Record<string, string>> = {
  rationale: "Why now",
  openQuestions: "Open questions",
  inScope: "In scope",
  outOfScope: "Out of scope",
  acceptance: "Accepted when",
  dependsOn: "Depends on",
  governedBy: "Governed by",
  risks: "Risks",
  estimate: "Estimate",
};
// Shown in the header or as the lead, so never as a field of the body.
const placed = new Set([
  "unit",
  "title",
  "version",
  "kind",
  "goal",
  "approvedBy",
  "supersedes",
  "supersededBy",
]);
const words = (key: string) =>
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/^./, (first) => first.toUpperCase())
    .replace(/ ./g, (rest) => rest.toLowerCase());

/**
 * Show one version of a unit's specification: what is to be done, what is
 * left out, how it is judged, and whether this version is approved.
 *
 * @experimental Its fields and layout may change in any release.
 */
@customElement("desk-implementation-card")
export default class ImplementationCard
  extends LitElement
  implements ImplementationCardProps
{
  static styles = unsafeCSS(styles);
  @property({ attribute: false }) card?: Card;
  @property({ attribute: false }) labels: Readonly<Record<string, string>> = {};
  @property({ attribute: false }) hrefFor?: (unit: string) => string;

  private unit(id: string) {
    const href = this.hrefFor?.(id);
    return href
      ? html`<a class="unit" href=${href}><code>${id}</code></a>`
      : html`<code class="unit">${id}</code>`;
  }
  private entry(item: Entry) {
    if (typeof item === "string") return html`${item}`;
    return item.href
      ? html`<a href=${item.href}>${item.label}</a>`
      : html`${item.label}`;
  }
  private field(key: string, value: FieldValue | undefined) {
    const items = Array.isArray(value)
      ? (value as readonly Entry[])
      : value === undefined || value === ""
        ? []
        : [value as Entry];
    if (!items.length) return nothing;
    const title = this.labels[key] ?? defaults[key] ?? words(key);
    // Unit ids read as a row of references. Everything else reads as text.
    const body =
      key === "dependsOn"
        ? html`<ul class="row">${items.map((id) => html`<li>${this.unit(String(id))}</li>`)}</ul>`
        : Array.isArray(value)
          ? html`<ul>${items.map((item) => html`<li>${this.entry(item)}</li>`)}</ul>`
          : html`<p>${this.entry(items[0])}</p>`;
    return html`<section class="field" data-field=${key}><h3>${title}</h3>${body}</section>`;
  }
  override render() {
    const card = this.card;
    if (!card) return html`<slot></slot>`;
    const replaced = card.supersededBy;
    // Fields keep the order the card states them in. The two scopes sit side by side.
    const fields = Object.keys(card).filter(
      (key) => !placed.has(key) && key !== "outOfScope",
    );
    if (card.outOfScope && !fields.includes("inScope")) fields.push("inScope");
    return html`<article aria-label=${card.title ?? card.unit} ?data-superseded=${!!replaced}>
      <header>
        ${this.unit(card.unit)}
        ${card.title ? html`<h2>${card.title}</h2>` : nothing}
        ${card.kind ? html`<span class="kind">${card.kind}</span>` : nothing}
        <span class="version">Version ${card.version}${card.supersedes ? html` · supersedes ${this.entry(card.supersedes)}` : nothing}</span>
        <span class="approval" data-state=${replaced ? "superseded" : card.approvedBy ? "approved" : "open"}>${
          replaced
            ? html`Superseded by ${this.entry(replaced)}`
            : card.approvedBy
              ? "Approved by " + card.approvedBy
              : "Needs approval"
        }</span>
      </header>
      <p class="goal">${card.goal}</p>
      ${fields.map((key) =>
        key === "inScope"
          ? html`<div class="scopes">${this.field("inScope", card.inScope)}${this.field("outOfScope", card.outOfScope)}</div>`
          : this.field(key, card[key]),
      )}
    </article>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-implementation-card": ImplementationCard;
  }
}
