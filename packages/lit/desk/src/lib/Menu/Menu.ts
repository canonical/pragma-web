import {
  html,
  LitElement,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import {
  activeEntry,
  drills,
  type Entry,
  entries,
  identity,
  linkURL,
  search,
  title,
} from "./navigation.js";
import styles from "./styles.css?inline";
import type { DeskItem, MenuProps, Presentation } from "./types.js";

/** A searchable list of desk links with independently expanding and drill-down branches. */
@customElement("desk-menu")
export default class Menu extends LitElement implements MenuProps {
  static styles = unsafeCSS(styles);
  @property({ type: Array }) items: DeskItem[] = [];
  @property() presentation: Presentation = "plain";
  @property() current = "";
  @property({ attribute: "storage-key" }) storageKey = "";
  @property() label = "Pages";
  @property({ type: Boolean }) searchable = false;
  @property({ type: Boolean, reflect: true }) collapsed = false;
  @state() private trail: DeskItem[] = [];
  @state() private query = "";
  private expanded = new Set<string>();
  private active?: Entry;
  private list: Entry[] = [];
  private desktopCollapsed = false;
  private savedScroll = 0;

  get path() {
    return this.active ? [...this.active.parents, this.active.item] : [];
  }
  private get links() {
    return this.shadowRoot?.querySelector<HTMLElement>("nav");
  }
  private get field() {
    return this.shadowRoot?.querySelector<HTMLInputElement>("input");
  }

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener("hashchange", this.navigate);
    window.addEventListener("popstate", this.navigate);
    window.addEventListener("keydown", this.shortcut);
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener("hashchange", this.navigate);
    window.removeEventListener("popstate", this.navigate);
    window.removeEventListener("keydown", this.shortcut);
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has("storageKey") || !this.hasUpdated) this.restore();
    if (
      changed.has("items") ||
      changed.has("current") ||
      changed.has("storageKey")
    ) {
      this.list = entries(this.items);
      this.resolve();
    }
  }
  private restore() {
    if (!this.hasUpdated && !this.inDrawer())
      this.desktopCollapsed = this.collapsed;
    if (!this.storageKey) return;
    try {
      const prefs = JSON.parse(localStorage.getItem(this.storageKey) ?? "{}");
      if (typeof prefs.collapsed === "boolean")
        this.desktopCollapsed = prefs.collapsed;
      this.collapsed = this.inDrawer() || this.desktopCollapsed;
      if (Array.isArray(prefs.expanded))
        this.expanded = new Set(prefs.expanded);
    } catch {}
  }
  private inDrawer() {
    return (
      this.parentElement?.classList.contains("desk-shell") &&
      window.matchMedia?.("(max-width:45rem)").matches
    );
  }
  restoreWidth() {
    this.collapsed = this.inDrawer() || this.desktopCollapsed;
  }
  private save() {
    if (!this.storageKey) return;
    try {
      localStorage.setItem(
        this.storageKey,
        JSON.stringify({
          collapsed: this.desktopCollapsed,
          expanded: [...this.expanded],
        }),
      );
    } catch {}
  }
  private resolve() {
    this.active = activeEntry(
      this.list,
      this.current || location.href,
      document.baseURI,
    );
    this.trail = this.path.filter(drills);
    this.dispatchEvent(new CustomEvent("desk-path"));
    for (const node of this.active?.parents ?? [])
      this.expanded.add(identity(node));
  }
  private navigate = () => {
    this.query = "";
    this.resolve();
    this.requestUpdate();
  };
  private shortcut = (event: KeyboardEvent) => {
    if (
      !this.searchable ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      this.hidden
    )
      return;
    const target = event.composedPath()[0];
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.matches("input,textarea,select"))
    )
      return;
    if (
      (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) ||
      (event.key === "/" && !event.metaKey && !event.ctrlKey)
    ) {
      event.preventDefault();
      this.focusSearch();
    }
  };
  async focusSearch() {
    this.collapsed = false;
    await this.updateComplete;
    this.field?.focus();
    this.field?.select();
  }
  private toggle() {
    this.collapsed = !this.collapsed;
    if (!this.inDrawer()) this.desktopCollapsed = this.collapsed;
    this.save();
    this.dispatchEvent(
      new CustomEvent("desk-toggle", {
        bubbles: true,
        composed: true,
        detail: { collapsed: this.collapsed },
      }),
    );
  }
  private move(item?: DeskItem) {
    this.trail = item ? [...this.trail, item] : this.trail.slice(0, -1);
    this.updateComplete.then(() => {
      if (this.links) this.links.scrollTop = 0;
      this.links?.querySelector<HTMLElement>("button,a")?.focus();
    });
  }
  private setQuery(value: string) {
    if (!this.query && value) this.savedScroll = this.links?.scrollTop ?? 0;
    this.query = value;
    this.updateComplete.then(() => {
      if (this.links) this.links.scrollTop = value ? 0 : this.savedScroll;
    });
  }
  private keyboard(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === "Escape") {
      if (this.query) {
        e.preventDefault();
        this.setQuery("");
        this.field?.focus();
      } else if (this.trail.length) {
        e.preventDefault();
        this.move();
      }
      return;
    }
    if (!this.query) return;
    const links = Array.from(
      this.links?.querySelectorAll<HTMLAnchorElement>("a") ?? [],
    );
    if (e.key === "Enter" && e.target === this.field) {
      e.preventDefault();
      links[0]?.click();
    }
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const i = links.indexOf(e.target as HTMLAnchorElement);
    const next = e.key === "ArrowDown" ? i + 1 : i - 1;
    if (next < 0 || next >= links.length) this.field?.focus();
    else links[next].focus();
  }
  private anchor(item: DeskItem, subtitle = "") {
    const href =
      item.url === undefined ? undefined : linkURL(item.url, document.baseURI);
    const number =
      ["ids", "both"].includes(this.presentation) &&
      item.key &&
      /^\d+$/.test(item.key);
    return href
      ? html`<a href=${href} aria-current=${ifDefined(this.active?.item === item ? "page" : undefined)}
     @click=${() => {
       if (this.query) this.setQuery("");
     }}>
     ${number ? html`<small>${item.key}</small> ` : nothing}${title(item)}
     ${subtitle ? html`<small class="path">${subtitle}</small>` : nothing}</a>`
      : html`<span>${title(item)}</span>`;
  }
  private tree(items: DeskItem[], parents: DeskItem[] = []): TemplateResult {
    return html`<ul>${items.map((item) => {
      if (parents.includes(item)) return nothing;
      if (item.presentational)
        return ["both", "groups"].includes(this.presentation)
          ? html`<li class="heading">${title(item)}</li>`
          : nothing;
      if (item.disabled)
        return html`<li aria-disabled="true">${title(item)}</li>`;
      const key = identity(item);
      const branch = !!item.items?.length;
      const drill = drills(item, parents.length);
      const open = this.expanded.has(key);
      const action = () => {
        if (drill) {
          this.move(item);
          return;
        }
        if (open) this.expanded.delete(key);
        else this.expanded.add(key);
        this.save();
        this.requestUpdate();
      };
      return html`<li><div class="row">
      ${item.url !== undefined || !branch ? this.anchor(item) : nothing}
      ${
        branch
          ? html`<button @click=${action} aria-label=${(drill ? "Enter " : "Toggle ") + title(item)} aria-expanded=${ifDefined(drill ? undefined : String(open))}>
       ${item.url === undefined ? title(item) : nothing}<span aria-hidden="true">${drill ? "›" : open ? "−" : "+"}</span></button>`
          : nothing
      }
     </div>${branch && !drill && open ? this.tree(item.items ?? [], [...parents, item]) : nothing}</li>`;
    })}</ul>`;
  }
  private results() {
    const matches = search(this.list, this.query, this.active).filter(
      ({ item }) => linkURL(item.url ?? "", document.baseURI),
    );
    return html`<p role="status">${matches.length ? matches.length + " " + (matches.length === 1 ? "result" : "results") : "No pages found. Try a title or ID."}</p>
   <ul>${matches.map(({ item, parents }) => html`<li>${this.anchor(item, parents.map(title).join(" › "))}</li>`)}</ul>`;
  }
  override render() {
    const scope = this.trail.at(-1);
    return html`<div class="menu" @keydown=${this.keyboard}>
     <header><slot name="title"></slot><button type="button" aria-expanded=${String(!this.collapsed)} aria-label=${this.collapsed ? "Open menu" : "Close menu"} @click=${this.toggle}>${this.collapsed ? "☰" : "‹"}</button></header>
     ${
       this.searchable
         ? html`<label><input type="search" aria-label="Search pages" placeholder="Search pages" aria-keyshortcuts="Control+k Meta+k /" .value=${this.query} @input=${(e: Event) => this.setQuery((e.target as HTMLInputElement).value)}>
     ${
       this.query
         ? html`<button aria-label="Clear search" @click=${() => {
             this.setQuery("");
             this.field?.focus();
           }}>×</button>`
         : html`<kbd>/</kbd>`
     }</label>`
         : nothing
     }
     <nav aria-label=${this.label}>
      ${
        this.query
          ? this.results()
          : html`${scope ? html`<button class="back" @click=${() => this.move()}>← ${this.trail.length > 1 ? title(this.trail[this.trail.length - 2]) : this.label}</button><strong>${this.anchor(scope)}</strong>` : nothing}
      ${this.items.length ? this.tree(scope?.items ?? this.items, this.trail) : html`<slot></slot>`}`
      }
     </nav>
     <footer><slot name="footer"></slot></footer>
   </div>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-menu": Menu;
  }
}
