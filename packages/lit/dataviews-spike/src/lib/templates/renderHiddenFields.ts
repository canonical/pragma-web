import { html } from "lit";
import { listHiddenFields } from "../utils/index.js";

/** The rest of the query, carried by a GET form beside its own controls. */
export default function renderHiddenFields(
  params: URLSearchParams | null,
  omit: readonly string[],
): unknown {
  return listHiddenFields(params, omit).map(
    ([name, value]) =>
      html`<input type="hidden" name=${name} value=${value} />`,
  );
}
