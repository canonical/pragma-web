import { html, LitElement, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import styles from "./styles.css?inline";
import type { OutlineProps } from "./types.js";

/** Follow authored heading anchors in a named article, including after route changes. */
@customElement("desk-outline")
export default class Outline extends LitElement implements OutlineProps {
  static styles = unsafeCSS(styles);
  @property({ attribute: "for" }) htmlFor = "";
  @property({ attribute: false }) hrefFor = (id: string) =>
    "#" + encodeURIComponent(id);
  @state() private headings: HTMLElement[] = [];
  @state() private active = "";
  @state() private open = true;
  private observer?: MutationObserver;
  private readonly compact = window.matchMedia?.("(max-width:68rem)");
  private layout = () => {
    this.open = !this.compact?.matches;
  };
  private highlight = () => {
    const container = document.getElementById(this.htmlFor);
    const top = Math.max(0, container?.getBoundingClientRect().top ?? 0);
    this.active =
      this.headings
        .filter((h) => h.getBoundingClientRect().top <= top + 32)
        .at(-1)?.id ?? "";
  };
  private observe() {
    this.observer?.disconnect();
    const container = document.getElementById(this.htmlFor);
    if (!container) {
      this.headings = [];
      return;
    }
    const collect = () => {
      this.headings = Array.from(
        container.querySelectorAll<HTMLElement>("h2[id],h3[id]"),
      ).filter((h) => h.id && h.textContent?.trim());
      this.highlight();
    };
    collect();
    this.observer = new MutationObserver(collect);
    this.observer.observe(container, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ["id"],
    });
  }
  override connectedCallback() {
    super.connectedCallback();
    this.layout();
    this.compact?.addEventListener("change", this.layout);
    window.addEventListener("scroll", this.highlight, true);
    if (this.hasUpdated) this.observe();
  }
  override disconnectedCallback() {
    this.observer?.disconnect();
    this.compact?.removeEventListener("change", this.layout);
    window.removeEventListener("scroll", this.highlight, true);
    super.disconnectedCallback();
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has("htmlFor")) this.observe();
    this.toggleAttribute("empty", this.headings.length === 0);
  }
  override render() {
    if (!this.headings.length) return null;
    return html`<details ?open=${this.open} @toggle=${(event: Event) => {
      this.open = (event.target as HTMLDetailsElement).open;
    }}>
 <summary>On this page</summary>
 <nav aria-label="On this page">${this.headings.map(
   (h) =>
     html`<a href=${this.hrefFor(h.id)} aria-current=${ifDefined(this.active === h.id ? "location" : undefined)} class=${h.localName} @click=${() => {
       if (this.compact?.matches) this.open = false;
     }}>${h.textContent}</a>`,
 )}</nav></details>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-outline": Outline;
  }
}
