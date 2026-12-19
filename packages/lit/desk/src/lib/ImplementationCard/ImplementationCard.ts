import { html, LitElement, nothing, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import styles from "./styles.css?inline";
import type {
  ImplementationCard as Card,
  ImplementationCardProps,
  Ruling,
} from "./types.js";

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
  @property({ attribute: false }) hrefFor?: (unit: string) => string;

  private unit(id: string) {
    const href = this.hrefFor?.(id);
    return href
      ? html`<a class="unit" href=${href}><code>${id}</code></a>`
      : html`<code class="unit">${id}</code>`;
  }
  private list(
    title: string,
    name: string,
    items: readonly unknown[] | undefined,
    entry = (item: unknown) => html`${item}`,
  ) {
    return items?.length
      ? html`<section class=${name}><h3>${title}</h3><ul>${items.map((item) => html`<li>${entry(item)}</li>`)}</ul></section>`
      : nothing;
  }
  override render() {
    const card = this.card;
    if (!card) return html`<slot></slot>`;
    const ruling = (item: unknown) => {
      const { label, href } =
        typeof item === "string" ? { label: item } : (item as Ruling);
      return href ? html`<a href=${href}>${label}</a>` : html`${label}`;
    };
    return html`<article aria-label=${card.title ?? card.unit}>
      <header>
        ${this.unit(card.unit)}
        ${card.title ? html`<h2>${card.title}</h2>` : nothing}
        <span class="version">Version ${card.version}${card.amends ? html` · amends ${card.amends}` : nothing}</span>
        <span class="approval" data-approved=${String(!!card.approvedBy)}>${card.approvedBy ? "Approved by " + card.approvedBy : "Needs approval"}</span>
      </header>
      <p class="goal">${card.goal}</p>
      ${card.rationale ? html`<p class="rationale">${card.rationale}</p>` : nothing}
      ${this.list("Open questions", "questions", card.openQuestions)}
      <div class="scopes">
        ${this.list("In scope", "scope", card.inScope)}
        ${this.list("Out of scope", "scope out", card.outOfScope)}
      </div>
      ${this.list("Accepted when", "criteria", card.acceptance)}
      ${this.list("Depends on", "depends", card.dependsOn, (id) => this.unit(String(id)))}
      ${this.list("Governed by", "rulings", card.governedBy, ruling)}
      ${this.list("Risks", "risks", card.risks)}
      ${card.estimate ? html`<p class="estimate"><strong>Estimate</strong> ${card.estimate}</p>` : nothing}
    </article>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-implementation-card": ImplementationCard;
  }
}
