import { unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import { Preference } from "../../utilities/Preference.js";
import styles from "../../utilities/preference.css?inline";
import type { FontSelectorProps } from "./types.js";

const defaults = new WeakMap<HTMLElement, string>();
/** Load only the chosen font, with an opt-out for offline and private hosts. */
@customElement("desk-font-selector")
export default class FontSelector
  extends Preference
  implements FontSelectorProps
{
  static styles = unsafeCSS(styles);
  @property({ type: Boolean }) local = false;
  protected setting = "font";
  protected label = "Font";
  protected options = {
    "": "System",
    "Ubuntu Sans": "Ubuntu Sans",
    Inter: "Inter",
    "Hanken Grotesk": "HK Grotesk",
    "EB Garamond": "EB Garamond",
  };
  protected apply(value: string) {
    const root = document.documentElement;
    const property = "--typography-font-family-default";
    if (!value) {
      const original = defaults.get(root);
      if (original === undefined) return;
      if (original) root.style.setProperty(property, original);
      else root.style.removeProperty(property);
      defaults.delete(root);
      return;
    }
    if (!defaults.has(root))
      defaults.set(root, root.style.getPropertyValue(property));
    const fallback =
      value === "EB Garamond" ? "Georgia, serif" : "system-ui, sans-serif";
    root.style.setProperty(property, '"' + value + '", ' + fallback);
    if (this.local) return;
    const url =
      "https://fonts.googleapis.com/css2?family=" +
      encodeURIComponent(value) +
      ":wght@400;500;600;700&display=swap";
    if (
      Array.from(
        document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
      ).some((link) => link.href === url)
    )
      return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    link.onerror = () => link.remove();
    document.head.append(link);
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-font-selector": FontSelector;
  }
}
