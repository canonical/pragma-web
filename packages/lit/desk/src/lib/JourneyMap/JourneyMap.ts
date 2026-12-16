import { html, LitElement, nothing, svg, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import { journeyGraph, peopleFor } from "./graph.js";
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
  @property({ reflect: true }) view: JourneyView = "graph";
  @property({ reflect: true }) selected?: string;

  private select(job: string) {
    this.person = undefined;
    this.route = undefined;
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
        <p><code>${journey.id}</code> ${peopleFor(journey).join(", ")}</p>
        <h3>${journey.label}</h3>
        ${journey.proposed ? html`<small>Proposed order</small>` : nothing}
      </div>
      ${journey.steps.length ? html`<ol>${journey.steps.map((step, index) => this.step(step, index))}</ol>` : html`<p>No steps mapped yet.</p>`}
    </article>`;
  }

  @state() private person?: string;
  @state() private route?: string;

  protected willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has("journeys") || (changed.has("selected") && this.selected)) {
      this.person = undefined;
      this.route = undefined;
    }
  }

  private trace(person?: string, route?: string) {
    if (this.selected) this.select(this.selected);
    this.person = person;
    this.route = route;
  }

  private network(jobs: string[], selected?: string) {
    const { height, endpoints, routeY, personY, participants } = journeyGraph(
      this.journeys,
      jobs,
    );
    const person = personY.has(this.person ?? "") ? this.person : undefined;
    const route = this.journeys.find((j) => j.id === this.route);
    const focused = !!(selected || person || route);
    const matches = (j: Journey) =>
      selected
        ? j.steps.some((s) => s.job === selected)
        : person
          ? (participants.get(j)?.includes(person) ?? false)
          : !route || j === route;
    const edge = (
      x: number,
      y: number,
      u: number,
      v: number,
      j: Journey,
      job?: string,
      actor?: string,
    ) => {
      const mid = (x + u) / 2;
      return svg`<path data-hit=${(!person || !actor || actor === person) && matches(j) && (!job || !selected || selected === job)} data-proposed=${!!j.proposed} d=${"M" + x + " " + y + "C" + mid + " " + y + " " + mid + " " + v + " " + u + " " + v}/>`;
    };
    return html`<div class="scroll" tabindex="0" role="region" aria-label="Personas, journeys and jobs">
      <div class="network" data-focused=${focused}>
        <div class="headings"><strong>Personas</strong><strong>Journeys</strong><strong>Jobs</strong></div>
        <div class="routes" style=${styleMap({ height: height + "px" })}>
          <svg aria-hidden="true" viewBox=${"0 0 1000 " + height} preserveAspectRatio="none">
            ${Array.from(routeY, ([j, y]) => participants.get(j)?.map((name) => edge(160, personY.get(name) ?? 0, 250, y, j, undefined, name)))}
            ${endpoints.map((t) => t.ports.map((port) => edge(550, routeY.get(port.route) ?? 0, 730, port.y, port.route, t.job)))}
          </svg>
          ${Array.from(personY, ([name, y]) => html`<button type="button" class="person" style=${styleMap({ top: y + "px" })} data-hit=${person ? name === person : this.journeys.some((j) => participants.get(j)?.includes(name) && matches(j))} aria-pressed=${name === person} @click=${() => this.trace(person === name ? undefined : name)}><span>${name}</span></button>`)}
          ${Array.from(
            routeY,
            ([
              j,
              y,
            ]) => html`<button type="button" class="route" style=${styleMap({ top: y + "px" })} title=${j.label} data-hit=${matches(j)} data-proposed=${!!j.proposed} aria-pressed=${route === j} @click=${() => this.trace(undefined, route === j ? undefined : j.id)}>
            <small><code>${j.id}</code>${j.proposed ? "Proposed · " : ""}${j.steps.length ? j.steps.length + (j.steps.length === 1 ? " step" : " steps") : "No steps"}</small>
            <span>${j.label}</span>
          </button>`,
          )}
          ${endpoints.map(
            ({ job, center, ports, jobHeight }) => html`
            ${ports.map((port) => html`<span class="order" aria-hidden="true" title=${port.route.id + " · " + job} style=${styleMap({ top: port.y + "px" })} data-hit=${matches(port.route) && (!selected || job === selected)}>${port.order}</span>`)}
            <button type="button" class="job" title=${job} style=${styleMap({ top: center + "px", height: jobHeight + "px" })}
              data-hit=${selected ? job === selected : ports.some((port) => matches(port.route))}
              data-proposed=${!ports.length} aria-pressed=${job === selected}
              aria-description=${ports.length ? ports.map((p) => p.route.id + ", step " + p.order).join(". ") : "Unmapped"}
              @click=${() => this.select(job)}><span>${job}</span>${ports.length ? nothing : html`<em>Unmapped</em>`}</button>
          `,
          )}
        </div>
      </div>
    </div>
    <p class="key">Numbers show step order. Dashed lines mark proposed journeys.</p>
    ${focused ? this.journeys.filter(matches).map((j) => this.line(j)) : nothing}`;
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
            ) => html`<th scope="col"><code>${journey.id}</code> ${peopleFor(journey).join(", ")}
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
          <button type="button" aria-pressed=${this.view === "graph"} @click=${() => {
            this.view = "graph";
          }}>Graph</button>
          <button type="button" aria-pressed=${this.view === "lines"} @click=${() => {
            this.view = "lines";
          }}>Sequences</button>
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
            : this.view === "graph" && (this.person || this.route)
              ? html`<strong>${this.person ?? this.route}</strong><button type="button" @click=${() => this.trace()}>Clear</button>`
              : html`<span>${this.journeys.length} journeys · ${jobs.length} jobs · ${unmapped.size} unmapped</span>
            <span>${this.view === "graph" ? "Choose a persona, journey or job to trace its connections." : "Choose a job to trace it."}</span>`
        }
      </div>
      ${
        this.view === "graph" && this.journeys.length
          ? this.network(jobs, selected)
          : this.view === "grid"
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
