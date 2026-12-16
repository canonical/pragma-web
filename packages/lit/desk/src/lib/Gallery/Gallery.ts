import { html, LitElement, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import styles from "./styles.css?inline";
import type { GalleryLayout, GalleryProps } from "./types.js";

/**
 * Arranges stills and clips without remounting them. A pair shares a row
 * when two four-column works fit. Study reserves an entire row for each.
 *
 * @slot - One or more desk-frame or desk-motion-frame elements, in reading order.
 */
@customElement("desk-gallery")
export default class Gallery extends LitElement implements GalleryProps {
  static styles = unsafeCSS(styles);

  @property({ reflect: true }) layout: GalleryLayout = "pairs";

  protected willUpdate() {
    if (this.layout !== "wall" && this.layout !== "study")
      this.layout = "pairs";
  }

  render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "desk-gallery": Gallery;
  }
}
