import { html, nothing, type TemplateResult } from "lit";
import renderValue from "../forms/renderValue.js";
import renderButton from "../templates/renderButton.js";
import spellId from "./spellId.js";
import type { FilterControlProps } from "./types.js";

/**
 * The input of a typed filter, with its label and its Clear: the text a
 * field must match, or one bound of a number or a date, which carries the
 * schema's limits.
 *
 * @param props - The control, and what it runs.
 * @param describedBy - The ids of what describes the input.
 * @param between - What stands between the label and the input.
 * @returns The label, the input and the Clear, in the order the sheets expect.
 */
export default function renderFilterInput(
  {
    control,
    filters,
    prefix,
  }: FilterControlProps<"text"> | FilterControlProps<"number" | "date">,
  describedBy: readonly string[],
  between: TemplateResult | typeof nothing = nothing,
): TemplateResult {
  const { id, clear } = control;
  const inputId = spellId(prefix, id);
  const bound = control.kind === "text" ? null : control;
  return html`<label for=${inputId} class="label">${control.label}</label
    >${between}<input
      id=${inputId}
      data-control=${id}
      class="input"
      type=${bound?.type ?? "text"}
      min=${bound?.min ?? nothing}
      max=${bound?.max ?? nothing}
      step=${bound?.type === "number" ? "any" : nothing}
      name=${control.name ?? nothing}
      ?readonly=${control.readOnly}
      aria-invalid=${String(control.invalid)}
      aria-describedby=${describedBy.join(" ") || nothing}
      .value=${renderValue(control.value)}
      @input=${({ target }: Event) => {
        const input = target as HTMLInputElement;
        // A native field that holds a part of a value reads as empty.
        filters.type(id, input.value, !input.validity.badInput);
      }}
    />${
      clear === null
        ? nothing
        : renderButton({
            importance: "tertiary",
            className: "clear",
            control: clear.id,
            label: clear.label,
            onClick: () => filters.choose(clear.id),
          })
    }`;
}
