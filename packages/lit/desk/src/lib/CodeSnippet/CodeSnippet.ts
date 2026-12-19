import { html, LitElement, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { grammar, highlight, load } from "./highlight.js";
import styles from "./styles.css?inline";
import type { CodeSnippetProps } from "./types.js";

/** Colour authored source once its grammar arrives. Until then the same text shows plain. */
@customElement("desk-code-snippet")
export default class CodeSnippet
  extends LitElement
  implements CodeSnippetProps
{
  static styles = unsafeCSS(styles);
  @property() language = "";
  @property() filename = "";
  @property({ type: Boolean, attribute: "line-numbers" }) lineNumbers = false;
  @property({ attribute: false }) code = "";
  @state() private authored = "";
  @state() private hint = "";
  @state() private copied = false;
  private observer = new MutationObserver(() => this.read());
  private read() {
    this.authored = (this.querySelector("pre") ?? this).textContent.replace(
      /^\n|\s+$/g,
      "",
    );
    this.hint =
      this.querySelector("[class*=language-]")?.className.match(
        /language-([^\s]+)/,
      )?.[1] ?? "";
  }
  private get source() {
    return this.code || this.authored;
  }
  private async copy() {
    try {
      await navigator.clipboard.writeText(this.source);
      this.copied = true;
      setTimeout(() => {
        this.copied = false;
      }, 2000);
    } catch {}
  }
  override connectedCallback() {
    super.connectedCallback();
    this.read();
    this.observer.observe(this, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ["class"],
    });
  }
  override disconnectedCallback() {
    this.observer.disconnect();
    super.disconnectedCallback();
  }
  override render() {
    const code = this.source;
    // "src/pages.js" names JavaScript and "Dockerfile" names itself.
    const extension = this.filename.split(/[/.]/).at(-1) ?? "";
    const name = grammar(this.language || this.hint || extension);
    const markup = name ? highlight(code, name) : undefined;
    if (name && markup === undefined)
      load(name).then((ready) => ready && this.requestUpdate());
    return html`${this.filename ? html`<header><span class="filename">${this.filename}</span></header>` : null}
 ${navigator.clipboard ? html`<button type="button" class="copy" aria-live="polite" @click=${this.copy}>${this.copied ? "Copied" : "Copy"}</button>` : null}
 <pre tabindex="0">${this.lineNumbers ? html`<span class="lines" aria-hidden="true">${code.split("\n").map((_, index) => index + 1 + "\n")}</span>` : null}<code>${markup === undefined ? code : unsafeHTML(markup)}</code></pre>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-code-snippet": CodeSnippet;
  }
}
