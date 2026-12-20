import { html, LitElement, nothing, type TemplateResult, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import { declarations, inline, inner, layout, own } from "./draw.js";
import { parse, read } from "./read.js";
import styles from "./styles.css?inline";
import type { AnatomyPart, AnatomyStackProps } from "./types.js";

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const levels = (item: AnatomyPart): number =>
  item.parts.reduce((most, child) => Math.max(most, 1 + levels(child)), 0);

/**
 * Draw an anatomy flat, or in 3D as layers the pointer orbits around.
 *
 * @experimental Its attributes, markings and drawing rules may change in any release.
 */
@customElement("desk-anatomy-stack")
export default class AnatomyStack
  extends LitElement
  implements AnatomyStackProps
{
  static styles = unsafeCSS(styles);
  @property() source = "";
  @property({ attribute: false }) anatomy?: object;
  @property({ reflect: true }) view: "2d" | "3d" = "2d";
  @property({ type: Number }) explode = 0.6;
  @property({ type: Boolean, attribute: "scroll" }) byScroll = false;
  @state() private root?: AnatomyPart;
  @state() private error = "";
  @state() private inspected?: AnatomyPart;
  private request = 0;
  // The drawn pose eases towards the wanted one, so the view never jumps.
  private wanted = { x: 0, y: 0, e: 0, t: 0, z: 1 };
  private pose = { x: 0, y: 0, e: 0, t: 0, z: 1 };
  private inside = false;
  private dragging = false;
  private opening = false;
  private hover = { x: 0, y: 0 };
  private turned = { x: 0, y: 0 };
  private frame = 0;
  private still = window.matchMedia?.("(prefers-reduced-motion: reduce)");

  private draw = () => {
    this.frame = 0;
    const ease = this.still?.matches ? 1 : this.dragging ? 0.2 : 0.07;
    let moving = false;
    for (const key of ["x", "y", "e", "t", "z"] as const) {
      const gap = this.wanted[key] - this.pose[key];
      this.pose[key] += Math.abs(gap) < 0.001 ? gap : gap * ease;
      moving ||= this.pose[key] !== this.wanted[key];
      this.style.setProperty("--" + key, this.pose[key].toFixed(4));
    }
    if (moving) this.frame = requestAnimationFrame(this.draw);
  };
  private aim(next: Partial<typeof this.wanted>) {
    Object.assign(this.wanted, next);
    this.frame ||= requestAnimationFrame(this.draw);
  }
  // Hovering looks around gently: the pointer's place on the canvas turns the
  // camera part of the way, and its centre is the front. Dragging turns further.
  private look() {
    const side = (value: number) => Math.min(1, Math.max(-1, value));
    this.aim({
      x: side(this.hover.x * 0.5 + this.turned.x),
      y: side(this.hover.y * 0.5 + this.turned.y),
    });
  }
  private place(event: PointerEvent) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width - 0.5) * 2,
      y: ((event.clientY - box.top) / box.height - 0.5) * 2,
    };
  }
  private turn = (event: PointerEvent) => {
    this.inside = true;
    if (this.view !== "3d") return;
    const next = this.place(event);
    // The opening three-quarter view gives way once the pointer arrives:
    // from then on the centre of the canvas faces the front.
    if (this.opening) this.turned = { x: 0, y: 0 };
    this.opening = false;
    if (this.dragging) {
      this.turned.x += (next.x - this.hover.x) * 1.5;
      this.turned.y += (next.y - this.hover.y) * 1.5;
    }
    this.hover = next;
    this.look();
  };
  private grab = (event: PointerEvent) => {
    if (this.view !== "3d") return;
    // A touch lands anywhere, so the view must not jump to where it landed.
    const next = this.place(event);
    this.turned.x += (this.hover.x - next.x) * 0.5;
    this.turned.y += (this.hover.y - next.y) * 0.5;
    this.hover = next;
    this.dragging = true;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.toggleAttribute("dragging", true);
  };
  private release = (event: PointerEvent) => {
    this.dragging = false;
    this.toggleAttribute("dragging", false);
    // A mouse goes back to looking from where it points, so the centre of the
    // canvas is always the front. A finger has no hover, so its turn stays.
    if (event.pointerType === "touch") return;
    this.turned = { x: 0, y: 0 };
    this.look();
  };
  private recentre = () => {
    this.turned = { x: 0, y: 0 };
    this.aim({ z: 1 });
    this.look();
  };
  // The wheel zooms, between 40% and 300%. Where the page scroll already
  // separates the layers, the wheel is left to the page.
  private zoom = (event: WheelEvent) => {
    if (this.byScroll) return;
    event.preventDefault();
    this.aim({
      z: Math.min(
        3,
        Math.max(0.4, this.wanted.z * Math.exp(-event.deltaY * 0.0015)),
      ),
    });
  };
  // Flat as the element enters the viewport, fully apart once it nears the top.
  private follow = () => {
    if (!this.byScroll) return;
    const { top } = this.getBoundingClientRect();
    this.explode = clamp((innerHeight * 0.85 - top) / (innerHeight * 0.6));
  };
  // A tall anatomy shrinks to fit the canvas, so the whole stack stays in view.
  private fit = () => {
    const canvas = this.shadowRoot?.querySelector<HTMLElement>(".canvas");
    const scene = canvas?.querySelector<HTMLElement>(".scene");
    if (!canvas || !scene?.offsetHeight) return;
    const room = (size: number) => Math.max(size - 96, 1);
    this.style.setProperty(
      "--fit",
      Math.min(
        1,
        room(canvas.clientHeight) / scene.offsetHeight,
        room(canvas.clientWidth) / scene.offsetWidth,
      ).toFixed(3),
    );
  };
  private sizes =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(this.fit);
  protected override updated() {
    this.sizes?.disconnect();
    for (const element of this.shadowRoot?.querySelectorAll(".canvas,.scene") ??
      [])
      this.sizes?.observe(element);
  }
  private async load() {
    const request = ++this.request;
    try {
      const root = this.anatomy
        ? read(this.anatomy)
        : await parse(this.source || (this.textContent ?? ""));
      if (request !== this.request) return;
      this.root = root;
      this.error = "";
    } catch (error) {
      if (request !== this.request) return;
      this.root = undefined;
      this.error = error instanceof Error ? error.message : String(error);
    }
  }
  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener("scroll", this.follow, true);
    window.addEventListener("resize", this.follow);
  }
  override disconnectedCallback() {
    window.removeEventListener("scroll", this.follow, true);
    window.removeEventListener("resize", this.follow);
    this.sizes?.disconnect();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    super.disconnectedCallback();
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (!this.hasUpdated || changed.has("source") || changed.has("anatomy"))
      this.load();
    if (changed.has("byScroll")) this.follow();
    if (changed.has("view")) {
      const apart = this.view === "3d";
      // Away from the pointer, 3D opens on a three-quarter view so the layers show.
      if (!apart || !this.inside)
        this.turned = apart ? { x: -0.4, y: -0.3 } : { x: 0, y: 0 };
      if (!apart || !this.inside) this.hover = { x: 0, y: 0 };
      this.opening = apart && !this.inside;
      this.aim({ t: apart ? 1 : 0 });
      this.look();
    }
    if (changed.has("view") || changed.has("explode"))
      this.aim({ e: this.view === "3d" ? clamp(this.explode) : 0 });
  }
  private box(item: AnatomyPart): TemplateResult {
    const optional = item.cardinality?.startsWith("0");
    const inspect = (event: Event) => {
      event.stopPropagation();
      this.inspected = item;
    };
    const styles = item.styles;
    // A part that has styles but names no layout is ordinary block flow: its children stack.
    const flow =
      Object.keys(styles).length && !("layout.type" in styles)
        ? { "layout.type": "block" }
        : {};
    const arranged = item.parts.length ? layout(styles) : "";
    const position = String(styles["layout.position"] ?? "");
    const placed = /^(absolute|fixed|sticky)$/.test(position);
    return html`<div class="part ${item.kind}" style=${styleMap(declarations(styles, own))} tabindex="0" ?data-optional=${optional} ?data-many=${item.cardinality?.endsWith("*")} ?data-inline=${inline(styles)} ?data-lifted=${/^(absolute|fixed)$/.test(position)} ?data-inspected=${this.inspected === item} @pointerover=${inspect} @focus=${inspect}>
      <span class="name">${item.label}${item.slot ? html`<small class="slot">slot ${item.slot}</small>` : nothing}${item.cardinality ? html`<small>${item.cardinality}</small>` : nothing}${arranged ? html`<small class="layout">${arranged}</small>` : nothing}${placed ? html`<small class="position">${position}</small>` : nothing}</span>
      ${item.parts.length ? html`<div class="parts" style=${styleMap(declarations({ ...flow, ...styles }, inner))}>${item.parts.map((child) => this.box(child))}</div>` : nothing}
    </div>`;
  }
  override render() {
    if (this.error) return html`<p role="alert">${this.error}</p>`;
    if (!this.root) return nothing;
    const shown = this.inspected ?? this.root;
    return html`<div part="controls"><button type="button" class="view" aria-pressed=${this.view === "3d"} @click=${() => {
      this.view = this.view === "3d" ? "2d" : "3d";
    }}>3D</button><label>Separation <input type="range" min="0" max="1" step="0.01" .value=${String(this.explode)} ?disabled=${this.byScroll || this.view !== "3d"} @input=${(
      event: Event,
    ) => {
      this.explode = Number((event.target as HTMLInputElement).value);
    }}></label></div>
    <div class="canvas" @pointermove=${this.turn} @pointerdown=${this.grab} @pointerup=${this.release} @pointercancel=${this.release} @dblclick=${this.recentre} @wheel=${this.zoom} @pointerleave=${() => {
      this.inside = false;
      this.inspected = undefined;
    }}><div class="scene" style="--levels:${levels(this.root)}">${this.box(this.root)}</div></div>
    <output>${shown.label}${shown.slot ? " · slot " + shown.slot : ""}${shown.cardinality ? " · " + shown.cardinality : ""}${Object.entries(shown.styles).map(([key, value]) => html` · <code>${key}: ${Array.isArray(value) ? value.join(" → ") : value}</code>`)}</output>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-anatomy-stack": AnatomyStack;
  }
}
