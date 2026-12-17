import { html, LitElement, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import type Menu from "../Menu/Menu.js";
import { linkURL, title } from "../Menu/navigation.js";
import type { DeskItem } from "../Menu/types.js";
import styles from "./styles.css?inline";
import type { BreadcrumbsProps } from "./types.js";
/** Show the path reported by an explicitly associated desk-menu, or authored crumbs. */
@customElement("desk-breadcrumbs")
export default class Breadcrumbs
  extends LitElement
  implements BreadcrumbsProps
{
  static styles = unsafeCSS(styles);
  @property({ attribute: "for" }) htmlFor = "";
  @property({ attribute: false }) ancestors: DeskItem[] = [];
  private menu?: Menu | null;
  private sync = () => this.requestUpdate();
  private observe() {
    this.menu?.removeEventListener("desk-path", this.sync);
    this.menu = document.getElementById(this.htmlFor) as Menu | null;
    this.menu?.addEventListener("desk-path", this.sync);
  }
  override connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.observe();
      this.sync();
    }
  }
  override disconnectedCallback() {
    this.menu?.removeEventListener("desk-path", this.sync);
    super.disconnectedCallback();
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has("htmlFor")) this.observe();
  }
  override render() {
    const path = [...this.ancestors, ...(this.menu?.path ?? [])];
    return html`<nav aria-label="Breadcrumb">${
      path.length
        ? path.map((item, index) => {
            const url =
              item.url &&
              linkURL(item.url, this.menu?.base || document.baseURI);
            if (index === path.length - 1)
              return html`<span aria-current="page">${title(item)}</span>`;
            return url
              ? html`<a href=${url}>${title(item)}</a>`
              : html`<span>${title(item)}</span>`;
          })
        : html`<slot></slot>`
    }</nav>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-breadcrumbs": Breadcrumbs;
  }
}
