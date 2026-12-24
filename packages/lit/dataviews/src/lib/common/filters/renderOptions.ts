import type { FiltersControl } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import renderFlag from "../templates/renderFlag.js";
import spellId from "./spellId.js";

type Option = Extract<
  FiltersControl,
  { readonly kind: "choices" }
>["options"][number];

/**
 * The options of a set or of a presence field: a checkbox or a radio each,
 * described by its count.
 *
 * @param props - The options, the native control that draws each, the name
 * a form submits them under, and what choosing one runs.
 * @returns One option a row.
 */
export default function renderOptions({
  options,
  type,
  name,
  prefix,
  onChoose,
}: {
  readonly options: readonly Option[];
  readonly type: "checkbox" | "radio";
  readonly name: string | undefined;
  readonly prefix: string;
  readonly onChoose: (id: string) => void;
}): unknown {
  return repeat(
    options,
    ({ id }) => id,
    ({ id, label, value, checked, disabled, count }): TemplateResult => {
      const countId = spellId(prefix, id, "count");
      return html`<div class="option">
        <label
          ><input
            type=${type}
            name=${name ?? nothing}
            value=${value}
            .checked=${renderFlag(checked)}
            ?disabled=${disabled}
            aria-describedby=${count === null ? nothing : countId}
            data-control=${id}
            @change=${() => onChoose(id)}
          />${label}</label
        >${
          count === null
            ? nothing
            : html`<span id=${countId} class="count">${count}</span>`
        }
      </div>`;
    },
  );
}
