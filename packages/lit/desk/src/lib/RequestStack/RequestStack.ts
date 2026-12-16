import { html, LitElement, nothing, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import {
  arrange,
  type Message,
  readMessage,
  type Sequence,
} from "./sequence.js";
import styles from "./styles.css?inline";
import type { RequestStackProps, RequestStep, RequestView } from "./types.js";

function path(step: Message) {
  switch (step.kind) {
    case "call":
      return `${step.from} calls ${step.to}`;
    case "response":
      return `${step.from} answers ${step.to}`;
    case "own":
      return step.from;
    default:
      return step.from ? `Note on ${step.from}` : "Note";
  }
}

/**
 * Read a request from top to bottom. A solid arrow calls another layer,
 * a dashed arrow answers, and a local action stays on its layer.
 */
@customElement("desk-request-stack")
export default class RequestStack
  extends LitElement
  implements RequestStackProps
{
  static styles = unsafeCSS(styles);
  @property() label = "Request stack";
  @property({ attribute: false }) steps?: readonly RequestStep[];
  @property({ attribute: false }) layers: readonly string[] = [];
  @property({ reflect: true }) view: RequestView = "sequence";
  @state() private written: RequestStep[] = [];
  private observer?: MutationObserver;

  override connectedCallback() {
    super.connectedCallback();
    this.readSource();
    this.observer = new MutationObserver(() => this.readSource());
    this.observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
  override disconnectedCallback() {
    this.observer?.disconnect();
    super.disconnectedCallback();
  }

  private readSource() {
    const list = this.querySelector("ol");
    const lines = list
      ? Array.from(list.children, (li) => li.textContent.trim())
      : (this.querySelector("pre")?.textContent.split("\n") ?? []);
    this.written = lines.filter((line) => line.trim()).map(readMessage);
  }

  private arrow(step: Message) {
    if (step.kind === "note" || step.kind === "own") {
      const col = step.origin < 0 ? "1 / -1" : String(step.origin + 1);
      return html`<span aria-hidden="true" class="marker" style=${styleMap({ gridColumn: col })}>${step.kind === "own" ? "●" : "✳"}</span>`;
    }
    const start = Math.min(step.origin, step.destination);
    const end = Math.max(step.origin, step.destination);
    const placement = {
      gridColumn: `${start + 1} / ${end + 2}`,
      "--half": `${50 / (end - start + 1)}%`,
    };
    return html`<span aria-hidden="true" class="arrow" data-reverse=${step.destination < step.origin}
      style=${styleMap(placement)}></span>`;
  }

  private message(step: Message, index: number) {
    return html`<li data-kind=${step.kind}>
      <div class="words">
        <code>${String(index + 1).padStart(2, "0")}</code>
        <div><small>${path(step)}</small>
        <p>${step.label}</p>
        ${step.note ? html`<p class="note">${step.note}</p>` : nothing}</div>
      </div>
      ${this.view === "sequence" ? html`<div class="track" aria-hidden="true">${this.arrow(step)}</div>` : nothing}
    </li>`;
  }

  private sequence({ lanes, messages }: Sequence) {
    const count = Math.max(1, lanes.length);
    return html`<div class="scroll" role="region" aria-label="Message sequence" tabindex="0">
      <div class="sequence" style=${styleMap({ "--lanes": String(count) })}>
        <div class="headings" aria-hidden="true">
          <span>Step</span>
          ${lanes.map((lane) => html`<span>${lane}</span>`)}
        </div>
        <ol>
          ${messages.map((step, i) => this.message(step, i))}
        </ol>
      </div>
    </div>`;
  }

  protected override render() {
    const steps = this.steps ?? this.written;
    if (!steps.length)
      return html`<slot><p role="status">No request steps yet.</p></slot>`;
    const model = arrange(steps, this.layers);
    return html`<section aria-label=${this.label}>
      <header>
        <h2>${this.label}</h2>
        <nav aria-label="Request views">
          <button type="button" aria-pressed=${this.view === "sequence"} @click=${() => {
            this.view = "sequence";
          }}>Sequence</button>
          <button type="button" aria-pressed=${this.view === "transcript"} @click=${() => {
            this.view = "transcript";
          }}>Transcript</button>
        </nav>
      </header>
      ${
        this.view === "sequence"
          ? html`<div class="key">
        <span><span class="sample" aria-hidden="true"></span>Call</span>
        <span><span class="sample response" aria-hidden="true"></span>Answer</span>
        <span><span aria-hidden="true">●</span>Local</span>
        <span><span aria-hidden="true">✳</span>Note</span>
      </div>
      ${this.sequence(model)}`
          : html`<ol class="transcript">${model.messages.map((step, i) => this.message(step, i))}</ol>`
      }
    </section>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-request-stack": RequestStack;
  }
}
