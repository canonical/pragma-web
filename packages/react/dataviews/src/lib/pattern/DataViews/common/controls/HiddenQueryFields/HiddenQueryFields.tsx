import type { QueryState } from "@canonical/dataviews-core";
import {
  listHiddenFields,
  QUERY_KEYS,
  type QueryDestination,
} from "@canonical/dataviews-core/bindings";
import { type ReactElement, useMemo } from "react";
import {
  useDataViewsValue,
  useRedrawOnDestinationInputs,
} from "../../../../../hooks/index.js";
import type { HiddenQueryFieldsProps } from "./types.js";

/** What the form's own input submits. */
const OWN_KEYS: readonly string[] = Object.freeze([QUERY_KEYS.search]);

/**
 * The destination a submission reaches: the applied query less the search
 * the input submits itself, from the first page, as a search command would
 * leave it.
 */
const readDestination = ({ slice, window }: QueryState): QueryDestination => ({
  slice: { ...slice, search: null },
  window: { ...window, page: 1, cursor: null },
});

/**
 * The hidden controls of a GET search form: every parameter of the
 * destination a submission reaches, less the search, which the form's own
 * input submits. A leaf of its own, so the form around it —
 * with every control in it — does not redraw each time the destination
 * moves: only this list does. It follows the query state, and the
 * adapter's other parameters, which move without it.
 *
 * @implements ds:apps.subcomponent.data_views-hidden_query_fields
 */
export default function HiddenQueryFields({
  provider,
}: HiddenQueryFieldsProps): ReactElement {
  const { query } = provider.store;
  // Spelled in render, so a redraw for the adapter's other parameters
  // spells them too.
  useRedrawOnDestinationInputs(provider);
  const href = query.spellHref(readDestination(useDataViewsValue(query.state)));
  const fields = useMemo(() => listHiddenFields(href, OWN_KEYS), [href]);
  return (
    <>
      {fields.map((field) => (
        <input
          key={field.key}
          type="hidden"
          name={field.name}
          value={field.value}
        />
      ))}
    </>
  );
}
