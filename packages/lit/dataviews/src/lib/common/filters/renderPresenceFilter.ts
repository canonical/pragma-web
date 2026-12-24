import { html, type TemplateResult } from "lit";
import renderOptions from "./renderOptions.js";
import spellId from "./spellId.js";
import type { FilterControlProps } from "./types.js";

const componentCssClassName = "ds data-views-filters-presence";

/**
 * One presence filter: a group of three radios, any record, records that
 * hold a value, and records that hold none. Arrow keys move within it
 * natively, choosing each radio they reach.
 *
 * @param props - The control, and what it runs.
 * @returns The group.
 */
export default function renderPresenceFilter({
  control,
  filters,
  prefix,
  scripted,
}: FilterControlProps<"presence">): TemplateResult {
  return html`<fieldset class=${componentCssClassName}>
    <legend class="legend">${control.label}</legend>
    ${renderOptions({
      options: control.choices,
      type: "radio",
      // Radios group by their name, so without an address they take one of
      // their own once scripts run; before, nothing may be submitted.
      name:
        control.name ??
        (scripted ? spellId(prefix, control.id, "group") : undefined),
      prefix,
      onChoose: filters.choose,
    })}
  </fieldset>`;
}
