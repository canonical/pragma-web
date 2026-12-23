import type { TextFilterOperator } from "../filter/index.js";
import { resolveFieldKind } from "../schema/index.js";
import phraseControl from "./phraseControl.js";
import presentInput from "./presentInput.js";
import type {
  FieldOf,
  FiltersAct,
  FiltersScene,
  PresentedControls,
} from "./types.js";

/** What a reader who types into a field expects, where it is offered. */
const FIRST_OPERATOR: TextFilterOperator = "contains";

/**
 * A text field: an input for each operator that stands, or one to type in
 * while none does. Each is known by its place, so an input keeps its focus
 * as its text comes to apply. Pure.
 *
 * @param scene - The field, its records and the words.
 * @returns The inputs, and what each control does.
 */
export default function presentTexts(
  scene: FiltersScene<FieldOf<"text">>,
): PresentedControls {
  const { definition, label, messages } = scene;
  const { field } = definition;
  // The table's row for a text field lists a text field's operators.
  const operators = resolveFieldKind(definition.kind)
    .operators as readonly TextFilterOperator[];
  const offered = operators.filter((operator) =>
    scene.offered.includes(operator),
  );
  const standing = operators.filter(
    (operator) => scene.findHandle(operator).applied.get().kind === "value",
  );
  const readOperators = (): readonly TextFilterOperator[] => {
    if (standing.length > 0) return standing;
    const first = [scene.match, FIRST_OPERATOR].find(
      (operator) => operator !== null && offered.includes(operator),
    );
    return [first ?? offered.at(0)].flatMap((operator) => operator ?? []);
  };
  const texts = readOperators().map((operator, place) => {
    const id = `${field}:${place}`;
    const matchId = `${id}:match`;
    const { shown, acts } = presentInput(scene, {
      id,
      operator,
      // Of several, another takes its place; with none offered, none does.
      leavesWhenCleared:
        standing.length > 1 || offered.length === 0 || scene.isShownByOne,
    });
    const handle = scene.findHandle<string>(operator);
    const applied = handle.applied.get();
    const canMatch = offered.includes(operator) && offered.length > 1;
    const match: FiltersAct = {
      id: matchId,
      kind: "match",
      field,
      standing:
        applied.kind === "value"
          ? {
              ref: { field, operator, nth: handle.nth.get() },
              operands: [applied.value],
            }
          : null,
    };
    return {
      acts: canMatch ? [...acts, match] : acts,
      control: {
        ...shown,
        kind: definition.kind,
        match:
          canMatch && scene.isScripted
            ? {
                id: matchId,
                label: messages.filterMatch(label),
                current: operator,
                options: offered.map((option) => ({
                  operator: option,
                  label: phraseControl(scene, option),
                  disabled: option !== operator && standing.includes(option),
                })),
              }
            : null,
      },
    };
  });
  return {
    controls: texts.map(({ control }) => control),
    acts: texts.flatMap(({ acts }) => acts),
  };
}
