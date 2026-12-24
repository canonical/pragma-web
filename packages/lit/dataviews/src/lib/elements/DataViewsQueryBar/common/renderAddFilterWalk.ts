import {
  type QueryBarSheet,
  type QueryBarSheetState,
  readKeyPress,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import renderValue from "../../../common/forms/renderValue.js";
import renderButton from "../../../common/templates/renderButton.js";

const componentCssClassName = "ds data-views-query-bar-add-filter-walk";
const listboxCssClassName = "ds data-views-query-bar-step-listbox";

type Walk = QueryBarSheetState["walk"];
type ListStep = Extract<Walk, { readonly kind: "list" }>;

/** The ids of the walk's own elements, one walk to a shadow root. */
const IDS = {
  input: "walk-input",
  format: "walk-format",
  fault: "walk-invalid",
  empty: "walk-empty",
  option: (index: number): string => `walk-option-${index}`,
};

/**
 * One step of "Add filter" as a full-width listbox, named by the step: the
 * fields, a field's operators or its values. Each option is a stop of its
 * own in turn, and is chosen by a click; the walk around it hears the keys.
 * With no option, the list itself holds the stop and says why.
 */
const renderStepListbox = (
  list: ListStep,
  onChoose: (id: string) => void,
): TemplateResult => {
  const { multiple, options, emptyText, tabStop } = list;
  return html`<div
      role="listbox"
      aria-label=${list.label}
      aria-multiselectable=${multiple ? "true" : nothing}
      aria-busy=${list.loading ? "true" : nothing}
      aria-describedby=${
        emptyText === null
          ? list.fault === null
            ? nothing
            : IDS.fault
          : IDS.empty
      }
      data-control=${list.id}
      tabindex=${tabStop === list.id ? "0" : nothing}
      class=${listboxCssClassName}
    >
      ${repeat(
        options,
        ({ id }) => id,
        ({ id, label, hint, name, selected }, index) =>
          html`<div
            id=${IDS.option(index)}
            role="option"
            class="option"
            data-control=${id}
            tabindex=${id === tabStop ? "0" : "-1"}
            aria-label=${name}
            aria-selected=${
              // Several: every option says whether it is chosen. One: only
              // the option chosen says so.
              multiple ? String(selected) : selected ? "true" : nothing
            }
            @click=${() => onChoose(id)}
          >
            ${
              multiple
                ? html`<span class="mark" aria-hidden="true"></span>`
                : nothing
            }<span class="label">${label}</span>${
              hint === null ? nothing : html`<span class="hint">${hint}</span>`
            }
          </div>`,
      )}
    </div>
    ${
      emptyText === null
        ? nothing
        : html`<span id=${IDS.empty} class="empty">${emptyText}</span>`
    }`;
};

/**
 * The sheet's "Add filter": a button that walks field, operator and value
 * inside the sheet, one step at a time, and adds the filter once it is
 * complete. Each step is a listbox named by it; a typed value is a labelled
 * input with its format. Back returns a step, or leaves from the first;
 * Escape leaves the walk, never the sheet.
 *
 * @param props - The walk as the sheet's machine shows it, the machine's
 * commands, and the words of its buttons.
 * @returns The walk.
 */
export default function renderAddFilterWalk({
  walk,
  sheet,
  messages,
}: {
  readonly walk: Walk;
  readonly sheet: Pick<
    QueryBarSheet,
    "startWalk" | "goBack" | "choose" | "type" | "add" | "press"
  >;
  readonly messages: {
    readonly addFilter: string;
    readonly goBack: string;
    readonly addClause: string;
  };
}): TemplateResult {
  const isOpen = walk.step !== "closed";
  return html`<div
    class=${isOpen ? `${componentCssClassName} open` : componentCssClassName}
    @keydown=${(event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement;
      const isTaken = sheet.press(
        target.dataset.control ?? "",
        readKeyPress(event, target instanceof HTMLInputElement ? target : null),
      );
      if (isTaken) event.preventDefault();
    }}
  >
    ${
      walk.step === "closed"
        ? renderButton({
            importance: "secondary",
            className: "add",
            control: walk.id,
            label: messages.addFilter,
            onClick: sheet.startWalk,
          })
        : html`<div class="bar">
              ${renderButton({
                importance: "tertiary",
                className: "back",
                label: messages.goBack,
                onClick: sheet.goBack,
              })}<span class="step">${walk.label}</span>
            </div>
            ${
              walk.kind === "list"
                ? renderStepListbox(walk, sheet.choose)
                : html`<div class="typed">
                    <label class="label" for=${IDS.input}
                      >${walk.inputLabel}</label
                    ><input
                      id=${IDS.input}
                      class="input"
                      type="text"
                      data-control=${walk.id}
                      placeholder=${walk.template ?? nothing}
                      aria-invalid=${walk.fault === null ? nothing : "true"}
                      aria-describedby=${
                        [
                          walk.format === null ? undefined : IDS.format,
                          walk.fault === null ? undefined : IDS.fault,
                        ]
                          .filter(Boolean)
                          .join(" ") || nothing
                      }
                      .value=${renderValue(walk.value)}
                      @input=${(event: Event) =>
                        sheet.type((event.target as HTMLInputElement).value)}
                    />${
                      walk.format === null
                        ? nothing
                        : html`<span id=${IDS.format} class="format"
                            >${walk.format}</span
                          >`
                    }
                  </div>`
            }${
              walk.fault === null
                ? nothing
                : html`<span id=${IDS.fault} class="invalid"
                    >${walk.fault}</span
                  >`
            }${
              walk.step === "value"
                ? renderButton({
                    importance: "primary",
                    className: "commit",
                    label: messages.addClause,
                    onClick: sheet.add,
                  })
                : nothing
            }`
    }
  </div>`;
}
