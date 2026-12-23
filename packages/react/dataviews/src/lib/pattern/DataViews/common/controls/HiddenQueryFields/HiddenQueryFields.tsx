import { listHiddenFields } from "@canonical/dataviews-core/bindings";
import { type ReactElement, useMemo } from "react";
import {
  useDataViewsValue,
  useRedrawOnDestinationInputs,
} from "../../../../../hooks/index.js";
import type { HiddenQueryFieldsProps } from "./types.js";

/**
 * The hidden controls of one of the composition's GET forms: every
 * parameter of the destination a submission reaches, less the names the
 * form's own controls submit. A leaf of its own, so the form around it —
 * with every control in it — does not redraw each time the destination
 * moves: only this list does. It follows the query state, and the
 * adapter's other parameters, which move without it.
 *
 * @implements ds:apps.subcomponent.data_views-hidden_query_fields
 */
export default function HiddenQueryFields({
  provider,
  readDestination,
  omit,
}: HiddenQueryFieldsProps): ReactElement {
  const { query } = provider.store;
  // Spelled in render, so a redraw for the adapter's other parameters
  // spells them too.
  useRedrawOnDestinationInputs(provider);
  const href = query.spellHref(readDestination(useDataViewsValue(query.state)));
  const fields = useMemo(() => listHiddenFields(href, omit), [href, omit]);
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
