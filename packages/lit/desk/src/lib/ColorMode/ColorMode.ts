import { unsafeCSS } from "lit";
import { customElement } from "lit/decorators.js";
import { Preference } from "../../utilities/Preference.js";
import styles from "../../utilities/preference.css?inline";
import type { ColorModeProps } from "./types.js";

const defaults = new WeakMap<HTMLElement, { theme?: string; scheme: string }>();
/** Choose a document color scheme or restore the host default. */
@customElement("desk-color-mode")
export default class ColorMode extends Preference implements ColorModeProps {
  static styles = unsafeCSS(styles);
  protected setting = "mode";
  protected label = "Color mode";
  protected options = { "": "System", light: "Light", dark: "Dark" };
  protected apply(value: string) {
    const root = document.documentElement;
    if (value) {
      if (!defaults.has(root))
        defaults.set(root, {
          theme: root.dataset.theme,
          scheme: root.style.colorScheme,
        });
      root.dataset.theme = value;
      root.style.colorScheme = value;
      return;
    }
    const original = defaults.get(root);
    if (!original) return;
    if (original.theme === undefined) delete root.dataset.theme;
    else root.dataset.theme = original.theme;
    root.style.colorScheme = original.scheme;
    defaults.delete(root);
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-color-mode": ColorMode;
  }
}
