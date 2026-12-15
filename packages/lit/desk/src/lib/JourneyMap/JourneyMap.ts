import { html, LitElement, nothing, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import styles from "./styles.css?inline";
import type {
  Journey,
  JourneyMapProps,
  JourneyStep,
  JourneyView,
} from "./types.js";

function frameLink(href?: string) {
  if (!href) return;
  try {
    if (
      ["http:", "https:", "file:"].includes(
        new URL(href, document.baseURI).protocol,
      )
    )
      return href;
  } catch {
    // The job remains meaningful even if the attached frame is unavailable.
  }
}

/**
 * Trace a person's goal through a sequence of jobs. The matrix reveals shared
 * work, missing coverage and the position of each job in every journey.
 */
@customElement("desk-journey-map")
export default class JourneyMap extends LitElement implements JourneyMapProps {
  static styles = unsafeCSS(styles);
  @property() label = "Journeys";
  @property({ attribute: false }) journeys: readonly Journey[] = [];
  @property({ attribute: false }) jobs: readonly string[] = [];
  @property({ reflect: true }) view: JourneyView = "lines";
  @property({ reflect: true }) selected?: string;

  private select(job: string) {
    this.selected = this.selected === job ? undefined : job;
    this.dispatchEvent(
      new CustomEvent("job-select", {
        detail: { job: this.selected },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private step(step: JourneyStep, index: number) {
    const link = frameLink(step.frame);
    return html`<li>
      <button type="button" aria-pressed=${this.selected === step.job} @click=${() => this.select(step.job)}>
        <span class="index">${String(index + 1).padStart(2, "0")}</span>
        ${step.job}
      </button>
      ${step.note ? html`<p>${step.note}</p>` : nothing}
      ${link ? html`<a href=${link} aria-label=${`View frame for ${step.job}`}>View frame ↗</a>` : nothing}
    </li>`;
  }

  private line(journey: Journey) {
    return html`<article>
      <div class="goal">
        <p><code>${journey.id}</code> ${journey.persona}</p>
        <h3>${journey.label}</h3>
        ${journey.proposed ? html`<small>Proposed order</small>` : nothing}
      </div>
      ${journey.steps.length ? html`<ol>${journey.steps.map((step, index) => this.step(step, index))}</ol>` : html`<p>No steps mapped yet.</p>`}
    </article>`;
  }

  private matrix(jobs: string[], unmapped: Set<string>) {
    return html`<div class="scroll" tabindex="0" role="region" aria-label="Job coverage">
      <table>
        <caption>Step numbers show when each job occurs. A dash means the journey skips that job.</caption>
        <thead><tr>
          <th scope="col">Job</th>
          ${this.journeys.map(
            (
              journey,
            ) => html`<th scope="col"><code>${journey.id}</code> ${journey.persona}
            <small>${journey.label}</small>
            ${journey.proposed ? html`<small>Proposed order</small>` : nothing}
          </th>`,
          )}
        </tr></thead>
        <tbody>${jobs.map(
          (job) => html`<tr data-active=${this.selected === job}>
          <th scope="row">
            <button type="button" aria-pressed=${this.selected === job} @click=${() => this.select(job)}>${job}</button>
            ${unmapped.has(job) ? html`<small>Unmapped</small>` : nothing}
          </th>
          ${this.journeys.map(
            (journey) => html`<td>
            ${
              journey.steps.some((s) => s.job === job)
                ? journey.steps.map((step, i) => {
                    if (step.job !== job) return nothing;
                    const href = frameLink(step.frame);
                    return href
                      ? html`<a href=${href} aria-label=${`${journey.id}, step ${i + 1}, view frame`}>${i + 1}</a> `
                      : html`<span>${i + 1}</span> `;
                  })
                : "—"
            }
          </td>`,
          )}
        </tr>`,
        )}</tbody>
      </table>
    </div>`;
  }

  protected override render() {
    if (!this.journeys.length && !this.jobs.length)
      return html`<slot><p role="status">No journeys yet.</p></slot>`;
    const steps = this.journeys.flatMap((journey) => journey.steps);
    const used = new Set(steps.map((step) => step.job));
    const jobs = Array.from(new Set([...this.jobs, ...used]));
    const unmapped = new Set(jobs.filter((job) => !used.has(job)));
    const selected =
      this.selected && jobs.includes(this.selected) ? this.selected : undefined;
    const matches = this.journeys.filter((journey) =>
      journey.steps.some((step) => step.job === selected),
    );
    return html`<section aria-label=${this.label}>
      <header>
        <h2>${this.label}</h2>
        <nav aria-label="Journey views">
          <button type="button" aria-pressed=${this.view === "lines"} @click=${() => {
            this.view = "lines";
          }}>Journeys</button>
          <button type="button" aria-pressed=${this.view === "grid"} @click=${() => {
            this.view = "grid";
          }}>Job coverage</button>
        </nav>
      </header>
      <div class="summary" role="status">
        ${
          selected
            ? html`<strong>${selected}</strong>
          <span>${matches.length ? `In ${matches.map((j) => j.id).join(", ")}` : "No journey yet"}</span>
          <button type="button" @click=${() => this.select(selected)}>Clear</button>`
            : html`<span>${this.journeys.length} journeys · ${jobs.length} jobs · ${unmapped.size} unmapped</span>
            <span>Choose a job to trace it.</span>`
        }
      </div>
      ${
        this.view === "grid"
          ? this.matrix(jobs, unmapped)
          : html`
        ${this.journeys.map((journey) => this.line(journey))}
        ${
          unmapped.size
            ? html`<footer><h3>Jobs without a journey</h3>
          ${Array.from(unmapped, (job) => html`<button type="button" aria-pressed=${this.selected === job} @click=${() => this.select(job)}>${job}</button>`)}
        </footer>`
            : nothing
        }
      `
      }
    </section>`;
  }
}
declare global {
  interface HTMLElementTagNameMap {
    "desk-journey-map": JourneyMap;
  }
}
