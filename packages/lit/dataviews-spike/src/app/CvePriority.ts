import { css, html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";

/** An application's own cell content, styled in its own root. */
@customElement("app-cve-priority")
export default class CvePriority extends LitElement {
  static override styles = css`
    span {
      border-inline-start: 4px solid var(--app-priority, #666);
      padding-inline-start: 0.5rem;
    }
  `;

  @property({ type: String })
  level = "";

  override render() {
    return html`<span>${this.level}</span>`;
  }
}
