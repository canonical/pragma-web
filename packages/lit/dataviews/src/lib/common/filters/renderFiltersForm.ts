import type {
  Filters,
  FiltersControl,
  FiltersState,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import interceptSubmit from "../forms/interceptSubmit.js";
import renderHiddenFields from "../forms/renderHiddenFields.js";
import renderSubmit from "../forms/renderSubmit.js";
import renderFilterControl from "./renderFilterControl.js";
import renderLinkRefusals from "./renderLinkRefusals.js";

const componentCssClassName = "ds data-views-filters";

/**
 * The collection's query-editing controls, offered as the provider's schema
 * and source allow: a GET form before scripts run, each edit applied after.
 * One shadow root may hold several, each under its own `id`.
 *
 * @param props - What the form shows and runs: the machine and its state,
 * the words, the form's `id`, which also starts the ids inside it, and what
 * else its root carries: a class, and a control's id for focus to find it.
 * @returns The form.
 */
export default function renderFiltersForm({
  filters,
  state: { groupId, controls, more, refusals, hidden },
  label,
  messages,
  id,
  className,
  control,
  scripted,
}: {
  readonly filters: Filters;
  readonly state: FiltersState;
  readonly label: string;
  readonly messages: {
    readonly moreFilters: string;
    readonly linkRefusals: string;
    readonly submitFilters: string;
  };
  readonly id: string;
  readonly className?: string | undefined;
  readonly control?: string | undefined;
  readonly scripted: boolean;
}): TemplateResult {
  const renderControls = (list: readonly FiltersControl[]): unknown =>
    repeat(
      list,
      (one) => one.id,
      (one) =>
        renderFilterControl({ control: one, filters, prefix: id, scripted }),
    );
  // The GET form needs an address; without one, scripts alone filter.
  const linked = hidden !== null;
  return html`<form
    id=${id}
    method=${linked ? "get" : nothing}
    class=${[componentCssClassName, !linked && "scripted", className]
      .filter(Boolean)
      .join(" ")}
    data-control=${control ?? nothing}
    @submit=${(event: Event) => {
      interceptSubmit(event);
      filters.submit();
    }}
  >
    <fieldset class="group" tabindex="-1" data-control=${groupId}>
      <legend class="legend">${label}</legend>
      ${renderControls(controls)}${
        more === null
          ? nothing
          : html`<details
              class="more"
              ?open=${more.open}
              @toggle=${({ target }: Event) =>
                filters.setMoreOpen((target as HTMLDetailsElement).open)}
            >
              <summary
                class="summary"
                @click=${(event: Event) => {
                  // The machine opens it, and places the controls at once:
                  // the platform tells of a toggle only in a later task.
                  event.preventDefault();
                  filters.setMoreOpen(!more.open);
                }}
                >${messages.moreFilters}</summary
              >
              ${renderControls(more.controls)}
            </details>`
      }
    </fieldset>
    ${
      refusals.length === 0
        ? nothing
        : renderLinkRefusals({
            refusals,
            label: messages.linkRefusals,
            prefix: id,
            scripted,
            onChoose: filters.choose,
          })
    }${
      hidden === null
        ? nothing
        : html`${renderHiddenFields(hidden)}${renderSubmit(
            messages.submitFilters,
          )}`
    }
  </form>`;
}
