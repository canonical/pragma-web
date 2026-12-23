import type { PredicateOperator } from "../query/index.js";
import { spellWireKey, spellWireValues } from "../wire/index.js";
import { GROUP_ID } from "./constants.js";
import phraseControl from "./phraseControl.js";
import spellActionHref from "./spellActionHref.js";
import type { FiltersAct, FiltersControl, FiltersScene } from "./types.js";

/**
 * The conjuncts at a control's address that it does not edit: each
 * read-only, with a Clear that removes it alone. Pure.
 *
 * @param scene - The field, its records and the words.
 * @param operator - The operator the control edits.
 * @returns The conjuncts, and what each Clear does.
 */
export default function presentFurther(
  scene: FiltersScene,
  operator: PredicateOperator,
): {
  readonly further: FiltersControl["further"];
  readonly acts: readonly FiltersAct[];
} {
  const { messages, hasHref } = scene;
  const { field } = scene.definition;
  const phrase = phraseControl(scene, operator);
  const conjuncts = scene
    .findHandle(operator)
    .others.get()
    .map(({ nth, operands }, place) => {
      const id = `${field}:also:${operator}:${nth}`;
      const values = spellWireValues({ field, operator, operands });
      // Presence reads as a phrase of its own, never as the value a link
      // spells it with.
      const label =
        operator === "isSet"
          ? messages.operatorPhrase({ operator, operands, label: phrase })
          : messages.filterAlso({ phrase, values });
      const edit = { remove: [{ field, operator, nth }], add: [] };
      return {
        edit,
        shown: {
          id,
          label,
          clear: {
            id: `${id}:clear`,
            label: messages.clearFilter(label),
            href: spellActionHref(scene, edit),
          },
          name: hasHref ? spellWireKey(field, operator, place + 1) : null,
          values,
        },
      };
    });
  return {
    further: conjuncts.map(({ shown }) => shown),
    acts: conjuncts.map(({ edit, shown }) => ({
      id: shown.clear.id,
      kind: "edit",
      edit,
      focus: GROUP_ID,
    })),
  };
}
