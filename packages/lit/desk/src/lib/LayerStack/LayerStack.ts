import { html, LitElement, nothing, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import styles from "./styles.css?inline";
import type { LayerStackProps, ModelLayer } from "./types.js";

/** Inspect a model from its foundations to its concrete implementation. */
@customElement("desk-layer-stack")
export default class LayerStack extends LitElement implements LayerStackProps {
  static styles = unsafeCSS(styles);
  @property() label = "Layers";
  @property({ attribute: false }) layers: readonly ModelLayer[] = [];
  @property({ reflect: true }) selected?: string;

  private choose(id: string) {
    this.selected = this.selected === id ? undefined : id;
    this.dispatchEvent(
      new CustomEvent("layer-select", {
        bubbles: true,
        composed: true,
        detail: { id: this.selected },
      }),
    );
  }

  private plate(layer: ModelLayer, i: number) {
    const next = this.layers[i + 1];
    const active = this.selected === layer.id;
    return html`<div class="level" style=${styleMap({ "--tone": layer.color })}>
     <button type="button" class="plate" aria-pressed=${active} aria-controls=${"note-" + i} @click=${() => this.choose(layer.id)}>
       <svg viewBox="0 0 260 148" aria-hidden="true" preserveAspectRatio="none">
         <path class="left" d="M2 68 130 134V145L2 79Z"/>
         <path class="right" d="M258 68 130 134V145L258 79Z"/>
         <path class="face" d="M2 68 130 2 258 68 130 134Z"/>
         <path class="inset" d="M14 68 130 8 246 68 130 128Z"/>
       </svg>
       <span class="caption"><strong title=${layer.label}>${layer.label}</strong><small>Layer ${i}${layer.subtitle ? " · " + layer.subtitle : ""}</small></span>
     </button>
     ${next && layer.down ? html`<span class="down" aria-hidden="true">${layer.down} ↓</span>` : nothing}
     ${next && layer.up ? html`<span class="up" aria-hidden="true">↑ ${layer.up}</span>` : nothing}
   </div>`;
  }
  protected render() {
    if (!this.layers.length) return html`<slot></slot>`;
    return html`<section aria-label=${this.label}>
     <div class="stack">${this.layers.map((layer, i) => this.plate(layer, i))}</div>
     <ol start="0">${this.layers.map((layer, i) => {
       const next = this.layers[i + 1];
       return html`<li id=${"note-" + i} data-active=${this.selected === layer.id} style=${styleMap({ "--tone": layer.color })}>
         <div class="heading"><button type="button" aria-pressed=${this.selected === layer.id} @click=${() => this.choose(layer.id)}>${i}. ${layer.label}</button>
         ${layer.tag ? html`<small>${layer.tag}</small>` : nothing}</div>
         ${layer.meta ? html`<p class="meta">${layer.meta}</p>` : nothing}
         <p>${layer.description}</p>
         ${next && layer.down ? html`<span class="sr">${layer.label} ${layer.down} ${next.label}.</span>` : nothing}
         ${next && layer.up ? html`<span class="sr">${next.label} ${layer.up} ${layer.label}.</span>` : nothing}
       </li>`;
     })}</ol>
   </section>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-layer-stack": LayerStack;
  }
}
