import { html, LitElement, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import styles from "./styles.css?inline";
import type { GridToggleProps } from "./types.js";
/** Inspect the computed grid of one explicitly named element. */
@customElement("desk-grid-toggle")
export default class GridToggle extends LitElement implements GridToggleProps {
  static styles = unsafeCSS(styles);
  @property({ attribute: "for" }) htmlFor = "";
  @property({ attribute: "storage-key" }) storageKey = "";
  @state() private enabled = false;
  @state() private columns: string[] = [];
  @state() private bounds: Record<string, string> = {};
  private observer?: ResizeObserver;
  private grid?: HTMLElement | null;
  private measure = () => {
    const grid = this.grid;
    if (!grid) return;
    const style = getComputedStyle(grid);
    const rect = grid.getBoundingClientRect();
    const px = (s: string) => Number.parseFloat(s) || 0;
    this.columns = style.gridTemplateColumns.match(/[\d.]+px/g) ?? [];
    this.bounds = {
      left: rect.left + grid.clientLeft + px(style.paddingLeft) + "px",
      top: rect.top + grid.clientTop + "px",
      height: grid.clientHeight + "px",
      columnGap: style.columnGap,
      gridTemplateColumns: this.columns.join(" "),
    };
  };
  private onScroll = () => {
    if (this.enabled) this.measure();
  };
  private watch() {
    this.observer?.disconnect();
    this.grid = document.getElementById(this.htmlFor);
    if (!this.grid) {
      this.columns = [];
      return;
    }
    this.measure();
    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(this.measure);
      this.observer.observe(this.grid);
    }
  }
  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener("scroll", this.onScroll, true);
    window.addEventListener("resize", this.measure);
    if (this.hasUpdated) this.watch();
  }
  override disconnectedCallback() {
    this.observer?.disconnect();
    window.removeEventListener("scroll", this.onScroll, true);
    window.removeEventListener("resize", this.measure);
    super.disconnectedCallback();
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    if (changed.has("htmlFor")) this.watch();
    if (changed.has("storageKey") && this.storageKey) {
      try {
        this.enabled =
          localStorage.getItem(this.storageKey + ":grid") === "true";
      } catch {}
    }
  }
  private toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.measure();
    if (this.storageKey)
      try {
        localStorage.setItem(this.storageKey + ":grid", String(this.enabled));
      } catch {}
  }
  override render() {
    return html`<button type="button" aria-pressed=${this.enabled} ?disabled=${!this.columns.length} @click=${this.toggle}>Grid <output>${this.columns.length}</output></button>
 ${this.enabled ? html`<div aria-hidden="true" style=${styleMap(this.bounds)}>${this.columns.map(() => html`<i></i>`)}</div>` : null}`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-grid-toggle": GridToggle;
  }
}
