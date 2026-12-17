import { html, LitElement, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";

/** One document setting, mirrored to other controls even without local storage. */
export abstract class Preference extends LitElement {
  @property({ attribute: "storage-key" }) storageKey = "pragma-desk";
  @state() private value = "";
  protected abstract setting: string;
  protected abstract label: string;
  protected abstract options: Record<string, string>;
  protected abstract apply(value: string): void;
  private get key() {
    return this.storageKey + ":" + this.setting;
  }
  private sync = (event: Event) => {
    if (event instanceof CustomEvent) {
      if (event.detail?.key === this.key) this.value = event.detail.value;
      return;
    }
    if (event instanceof StorageEvent && event.key && event.key !== this.key)
      return;
    this.restore();
  };
  private restore() {
    try {
      const saved = localStorage.getItem(this.key) ?? "";
      this.value = Object.hasOwn(this.options, saved) ? saved : "";
      this.apply(this.value);
    } catch {}
  }
  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener("desk-preference", this.sync);
    window.addEventListener("storage", this.sync);
    window.addEventListener("pageshow", this.sync);
    if (this.hasUpdated) this.restore();
  }
  override disconnectedCallback() {
    window.removeEventListener("desk-preference", this.sync);
    window.removeEventListener("storage", this.sync);
    window.removeEventListener("pageshow", this.sync);
    super.disconnectedCallback();
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has("storageKey")) this.restore();
  }
  private change(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.value = value;
    this.apply(value);
    try {
      localStorage.setItem(this.key, value);
    } catch {}
    this.dispatchEvent(
      new CustomEvent("desk-preference", {
        bubbles: true,
        composed: true,
        detail: { key: this.key, value },
      }),
    );
  }
  override render() {
    return html`<select aria-label=${this.label} @change=${this.change}>${Object.entries(this.options).map(([v, label]) => html`<option value=${v} .selected=${live(this.value === v)}>${label}</option>`)}</select>`;
  }
}
