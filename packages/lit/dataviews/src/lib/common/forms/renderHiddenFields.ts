import { html, type TemplateResult } from "lit";

/** One parameter a GET form carries beside its controls. */
type HiddenField = { readonly name: string; readonly value: string };

/**
 * The hidden controls of a GET form: what the address holds beside what the
 * form's own controls submit.
 *
 * @param fields - The parameters, in the order they are submitted.
 * @returns One hidden input each.
 */
export default function renderHiddenFields(
  fields: readonly HiddenField[],
): readonly TemplateResult[] {
  return fields.map(
    ({ name, value }) =>
      html`<input type="hidden" name=${name} value=${value} />`,
  );
}
