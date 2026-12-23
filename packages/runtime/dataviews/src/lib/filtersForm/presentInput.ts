import type { PredicateOperator } from "../query/index.js";
import { spellWireKey } from "../wire/index.js";
import { GROUP_ID } from "./constants.js";
import describeFeedback from "./describeFeedback.js";
import phraseControl from "./phraseControl.js";
import presentFurther from "./presentFurther.js";
import type { FiltersAct, FiltersScene } from "./types.js";

/** Which input is presented. */
type InputPlace = {
  readonly id: string;
  readonly operator: PredicateOperator;
  /** Cleared, it goes, so focus goes to the group and not to the input. */
  readonly leavesWhenCleared: boolean;
};

/**
 * What a control that is typed in shows, whatever its kind: its text, what
 * became of it, and the Clear that removes what applies. Pure.
 *
 * @param scene - The field, its records and the words.
 * @param place - The input's id, and the operator it edits.
 * @returns What it shows, and what the input and its Clear do.
 */
export default function presentInput(
  scene: FiltersScene,
  { id, operator, leavesWhenCleared }: InputPlace,
) {
  const { messages } = scene;
  const { field } = scene.definition;
  const handle = scene.findHandle(operator);
  const { input, feedback } = handle.state.get();
  const isStanding = handle.applied.get().kind === "value";
  const label = phraseControl(scene, operator);
  const clearId = `${id}:clear`;
  const { further, acts: furtherActs } = presentFurther(scene, operator);
  const acts: readonly FiltersAct[] = [
    { id, kind: "type", handle },
    ...(isStanding
      ? [
          {
            id: clearId,
            kind: "set",
            handle,
            readOperands: () => null,
            focus: leavesWhenCleared ? GROUP_ID : id,
          } as const,
        ]
      : []),
    ...furtherActs,
  ];
  return {
    shown: {
      id,
      label,
      name: scene.hasHref ? spellWireKey(field, operator) : null,
      value: input,
      readOnly: !scene.offered.includes(operator),
      invalid: feedback.status === "invalid" || feedback.status === "refused",
      message: describeFeedback(feedback, isStanding, messages),
      clear: isStanding
        ? { id: clearId, label: messages.clearFilter(label) }
        : null,
      further,
    },
    acts,
  };
}
