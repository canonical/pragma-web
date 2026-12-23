import { listPanelConjuncts, placeConjuncts } from "../clauses/index.js";
import {
  type HiddenField,
  listHiddenFields,
  spellWireKey,
  spellWireValues,
} from "../wire/index.js";
import type { FilterScene } from "./types.js";

/**
 * What a panel's GET form carries beside its own controls until scripts run:
 * the query from page one, less the conjuncts its controls submit, and any
 * further conjunct at their addresses. Null once scripts ran, and where the
 * query has no address. Pure.
 *
 * @param scene - The filter, its conjuncts and the query group.
 * @returns The hidden controls, or null.
 */
export default function listPanelFields({
  definition,
  conjuncts,
  offered,
  group,
  hasHref,
  isScripted,
}: FilterScene): readonly HiddenField[] | null {
  if (isScripted || !hasHref) return null;
  const claimed = listPanelConjuncts(definition, conjuncts, offered);
  const { slice, window } = group.state.get();
  const filter = placeConjuncts(slice)
    .filter(
      ({ ref }) =>
        !claimed.some(
          (one) =>
            one.ref.field === ref.field &&
            one.ref.operator === ref.operator &&
            one.ref.nth === ref.nth,
        ),
    )
    .map(({ predicate }) => predicate);
  const href = group.spellHref({
    slice: { ...slice, filter },
    window: { ...window, page: 1, cursor: null },
  });
  const further = claimed.flatMap(({ predicate, ref }) => {
    // The first at each address is the panel's own control.
    if (ref.nth === 0) return [];
    const name = spellWireKey(ref.field, ref.operator, ref.nth);
    return spellWireValues(predicate).map((value) => ({
      key: `${name}=${value}`,
      name,
      value,
    }));
  });
  return [...listHiddenFields(href, []), ...further];
}
