import { html, LitElement, type PropertyValues, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { searchShortcut } from "../../utilities/shortcut.js";
import type Menu from "../Menu/Menu.js";
import { entries, linkURL, search, title } from "../Menu/navigation.js";
import type { DeskItem } from "../Menu/types.js";
import styles from "./styles.css?inline";
import type { SearchProps, SearchProvider, SearchResult } from "./types.js";

/** Rank menu destinations immediately and append results from an optional corpus. */
@customElement("desk-search")
export default class Search extends LitElement implements SearchProps {
  static styles = unsafeCSS(styles);
  @property({ attribute: false }) items: DeskItem[] = [];
  @property({ attribute: "for" }) htmlFor = "";
  @property() placeholder = "Search pages";
  @property() base = document.baseURI;
  @property({ attribute: false }) provider?: SearchProvider;
  @state() private query = "";
  @state() private results: SearchResult[] = [];
  @state() private status = "";
  private pending?: AbortController;
  private get field() {
    return this.shadowRoot?.querySelector("input");
  }
  private shortcut = (event: KeyboardEvent) =>
    searchShortcut(event, this, () => {
      this.field?.focus();
      this.field?.select();
    });
  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener("keydown", this.shortcut);
  }
  override disconnectedCallback() {
    window.removeEventListener("keydown", this.shortcut);
    this.find("");
    super.disconnectedCallback();
  }
  protected override updated(changed: PropertyValues<this>) {
    if (this.query && changed.has("provider")) this.find(this.query);
  }
  private async find(value: string) {
    this.pending?.abort();
    this.query = value;
    this.results = [];
    this.status = "";
    if (!value.trim() || !this.provider) return;
    this.status = "Searching documents…";
    const request = new AbortController();
    this.pending = request;
    try {
      const results = await this.provider(value, { signal: request.signal });
      if (request.signal.aborted) return;
      this.results = results;
      this.status = "";
    } catch {
      if (!request.signal.aborted) this.status = "Document search unavailable.";
    }
  }
  private keyboard(event: KeyboardEvent) {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.find("");
      this.field?.focus();
      return;
    }
    const links = Array.from(this.shadowRoot?.querySelectorAll("a") ?? []);
    if (event.key === "Enter" && event.target === this.field) {
      event.preventDefault();
      links[0]?.click();
      return;
    }
    if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const index = links.indexOf(event.target as HTMLAnchorElement);
    const next = links[index + (event.key === "ArrowUp" ? -1 : 1)];
    if (next) next.focus();
    else this.field?.focus();
  }
  override render() {
    const menu = document.getElementById(this.htmlFor) as Menu | null;
    const local: SearchResult[] = this.query
      ? search(entries(menu?.items ?? this.items), this.query).map(
          ({ item, parents }) => ({
            label: title(item),
            url: item.url ?? "",
            path: parents.map(title),
          }),
        )
      : [];
    const seen = new Set<string>();
    const links = [...local, ...this.results].map((result) => {
      const url = linkURL(result.url, menu?.base || this.base);
      if (!url || seen.has(url)) return null;
      seen.add(url);
      return html`<li><a href=${url} @click=${() => this.find("")}>${result.label}
 ${result.path?.length ? html`<small>${result.path.join(" › ")}</small>` : null}
 ${result.description ? html`<span>${result.description}</span>` : null}</a></li>`;
    });
    return html`<search @keydown=${this.keyboard}>
 <input type="search" aria-label=${this.placeholder} placeholder=${this.placeholder} aria-keyshortcuts="Control+k Meta+k /" .value=${live(this.query)} @input=${(event: Event) => this.find((event.target as HTMLInputElement).value)}>
 ${this.query ? html`<p role="status">${seen.size} ${seen.size === 1 ? "result" : "results"} ${this.status}</p><ul>${links}</ul>` : null}</search>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-search": Search;
  }
}
