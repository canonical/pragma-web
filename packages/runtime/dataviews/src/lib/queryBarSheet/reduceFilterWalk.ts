import type { PredicateOperand } from "../query/index.js";
import { CLOSED_WALK } from "./constants.js";
import type { FilterWalkAction, FilterWalkState } from "./types.js";

/** The values with one ticked, or unticked where they held it. */
const toggleOperand = (
  operands: readonly PredicateOperand[],
  operand: PredicateOperand,
): readonly PredicateOperand[] =>
  operands.some((held) => Object.is(held, operand))
    ? operands.filter((held) => !Object.is(held, operand))
    : [...operands, operand];

/** The walk one step back, leaving from the first. */
const goBack = (state: FilterWalkState): FilterWalkState => {
  if (state.step === "value") {
    return { ...state, step: "operator", invalid: null };
  }
  return state.step === "operator" ? { ...state, step: "field" } : CLOSED_WALK;
};

/**
 * Move the "Add filter" walk: opening starts at the field, each choice moves
 * on, a field or an operator chosen again keeps what follows only while it
 * is the same, values toggle, and Back returns a step, leaving from the
 * first. Leaving drops everything chosen. Pure.
 *
 * @param state - Where the walk stands; closed when left out.
 * @param action - What happened.
 * @returns Where it stands next.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function reduceFilterWalk(
  state: FilterWalkState = CLOSED_WALK,
  action: FilterWalkAction,
): FilterWalkState {
  switch (action.type) {
    case "open":
      return { ...CLOSED_WALK, step: "field" };
    case "chooseField":
      return action.field === state.field
        ? { ...state, step: "operator" }
        : { ...CLOSED_WALK, step: "operator", field: action.field };
    case "chooseOperator":
      return action.operator === state.operator
        ? { ...state, step: "value" }
        : {
            ...CLOSED_WALK,
            step: "value",
            field: state.field,
            operator: action.operator,
          };
    case "toggleValue":
      return {
        ...state,
        operands: toggleOperand(state.operands, action.operand),
        invalid: null,
      };
    case "type":
      return { ...state, typed: action.text, invalid: null };
    case "invalid":
      return { ...state, invalid: action.reason };
    case "back":
      return goBack(state);
    case "leave":
      return CLOSED_WALK;
  }
}
