import { html, LitElement, nothing, type PropertyValues, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import styles from "./styles.css?inline";
import type { FrameProps } from "./types.js";

function pixels(value: number | undefined) {
  return value && Number.isFinite(value) && value > 0 ? value : undefined;
}

/**
 * A named illustration with an optional caption, notes and full-size link.
 * Place the artwork in the default slot. Give the host an id to make it citable.
 * Supply a title or alt text on embedded artwork.
 *
 * @slot - The artwork, such as a labelled iframe, an image or hand-written HTML.
 * @slot caption - A short description.
 * @slot notes - Additional notes or an ordered list of annotations.
 */
@customElement("desk-frame")
export default class Frame extends LitElement implements FrameProps {
  static styles = [unsafeCSS(styles)];

  @property({ type: Number }) width?: number;
  @property({ type: Number }) height?: number;
  @property() href?: string;

  @property({ attribute: "id" }) private reference?: string;

  private resize?: ResizeObserver;
  private sourceChanges?: MutationObserver;

  protected get dimensions() {
    const source = this.querySelector(
      ":scope > :is(iframe, img, video, canvas):not([slot])",
    );
    const width = pixels(this.width ?? Number(source?.getAttribute("width")));
    const height = pixels(
      this.height ?? Number(source?.getAttribute("height")),
    );
    return { width, height };
  }

  connectedCallback() {
    super.connectedCallback();
    // Image and iframe dimensions may be edited without replacing the element.
    this.sourceChanges = new MutationObserver((records) => {
      if (
        records.some(({ target, type }) =>
          type === "childList"
            ? target === this
            : target.parentElement === this,
        )
      )
        this.requestUpdate();
    });
    this.sourceChanges.observe(this, {
      attributes: true,
      attributeFilter: ["width", "height", "slot"],
      childList: true,
      subtree: true,
    });
    if (this.hasUpdated) this.requestUpdate();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.resize?.disconnect();
    this.sourceChanges?.disconnect();
  }

  protected updated(_changed: PropertyValues) {
    const { width, height } = this.dimensions;
    this.toggleAttribute(
      "data-landscape",
      !!width && !!height && width > height,
    );
    this.resize?.disconnect();
    const fixed = this.renderRoot.querySelector<HTMLElement>(".fixed");
    if (!fixed || !width || !this.isConnected) return;
    // Leave the caption and notes in ordinary document flow at the reader's font size.
    this.resize = new ResizeObserver(([entry]) => {
      if (entry)
        fixed.style.setProperty(
          "--frame-scale",
          String(Math.min(1, entry.contentRect.width / width)),
        );
    });
    this.resize.observe(fixed);
  }

  protected renderArtwork() {
    const { width, height } = this.dimensions;
    const fixed = width && height;
    return html`<div part="artwork" class=${fixed ? "fixed" : ""}>
      <div part="surface"><slot></slot></div>
    </div>`;
  }

  render() {
    const { width, height } = this.dimensions;
    const hasLegend = !!(
      this.reference ||
      this.href ||
      this.querySelector(':scope > [slot="caption"], :scope > [slot="notes"]')
    );
    return html`<figure part="frame" style=${styleMap({
      "--frame-width": width ? `${width}px` : undefined,
      "--frame-height": height ? `${height}px` : undefined,
      "--frame-aspect": width && height ? `${width} / ${height}` : undefined,
    })}>
      ${this.renderArtwork()}
      <figcaption part="legend" ?hidden=${!hasLegend}>
        ${this.reference ? html`<a part="reference" href=${`#${encodeURIComponent(this.reference)}`}>${this.reference}</a>` : nothing}
        <slot name="caption"></slot>
        <slot name="notes"></slot>
        ${this.href ? html`<a part="open" href=${this.href} target="_blank" rel="noopener">Open full size ↗</a>` : nothing}
      </figcaption>
    </figure>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "desk-frame": Frame;
  }
}
