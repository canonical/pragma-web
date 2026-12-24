import { html, nothing, type TemplateResult } from "lit";
import renderFilterAction from "./renderFilterAction.js";
import renderOptions from "./renderOptions.js";
import type { FilterControlProps } from "./types.js";

const componentCssClassName = "ds data-views-filters-choices";

/**
 * One closed-set filter: a checkbox per option with its count, and the
 * switch that turns the set into the other.
 *
 * @param props - The control, and what it runs.
 * @returns The group.
 */
export default function renderChoicesFilter({
  control,
  filters,
  prefix,
  scripted,
}: FilterControlProps<"choices">): TemplateResult {
  return html`<fieldset class=${componentCssClassName}>
    <legend class="legend">${control.label}</legend>
    ${renderOptions({
      options: control.options,
      type: "checkbox",
      name: control.name ?? undefined,
      prefix,
      onChoose: filters.choose,
    })}${
      control.switch === null
        ? nothing
        : renderFilterAction({
            action: control.switch,
            className: "switch",
            scripted,
            onChoose: filters.choose,
          })
    }
  </fieldset>`;
}
