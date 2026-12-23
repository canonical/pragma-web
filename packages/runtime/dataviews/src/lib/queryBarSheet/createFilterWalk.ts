import { assertInvariant } from "../assertion/index.js";
import {
  type QueryBarOption,
  speakClause,
  suggestOptions,
} from "../clauses/index.js";
import type { KeyPress } from "../keyboard/index.js";
import type { MachineScope } from "../machine/index.js";
import type { Predicate } from "../query/index.js";
import { findStandingDraft } from "../queryBar/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { INPUT_ID, WALK_ID } from "./constants.js";
import createOptionStop from "./createOptionStop.js";
import presentWalk from "./presentWalk.js";
import reduceFilterWalk from "./reduceFilterWalk.js";
import type { FilterWalk, FilterWalkAction, WalkOption } from "./types.js";

/** What the walk tells the sheet around it. */
type FilterWalkEvents = {
  /** Focus is to go to this control. */
  readonly onFocus: (controlId: string) => void;
  /** The filter applies, or did already. */
  readonly onAdded: (predicate: Predicate) => void;
};

/**
 * Create the sheet's "Add filter": a field, an operator and a value, each a
 * step, and the filter they make added to the query. Each step taken is said,
 * and asks for the focus.
 *
 * @note Impure: holds the filter being built, writes the query and announces.
 *
 * @param scope - The query group, the words and the voice.
 * @param events - What the sheet is told.
 * @returns The walk.
 */
export default function createFilterWalk(
  scope: MachineScope,
  { onFocus, onAdded }: FilterWalkEvents,
): FilterWalk {
  const { group, schema, capabilities, say } = scope;
  let walk = reduceFilterWalk(undefined, { type: "leave" });
  const findDefinition = (): SchemaFieldDefinition | undefined =>
    walk.field === null ? undefined : schema.findField(walk.field);
  /** Whether the step takes a typed value; every other one has a list. */
  const isTyped = (): boolean =>
    walk.step === "value" && findDefinition()?.kind !== "choices";
  /** Whether the server's options for the value are still to come. */
  const isLoading = (): boolean => {
    const definition = findDefinition();
    return (
      walk.step === "value" &&
      definition?.kind === "choices" &&
      definition.options === undefined &&
      scope.readFacets().latest === null
    );
  };
  const isSelected = (id: string): boolean => {
    if (walk.step === "field") return id === walk.field;
    if (walk.step === "operator") return id === walk.operator;
    return walk.operands.some((operand) => String(operand) === id);
  };
  /** The step's options, as the bar's suggestions read them. */
  const listOptions = (): readonly WalkOption[] => {
    const { step, field, operator } = walk;
    if (step === "closed") return [];
    return suggestOptions({
      ...scope.readWords(),
      part: step,
      // It holds nothing yet: what was chosen before Back can be chosen again.
      draft:
        field === null
          ? null
          : { kind: "predicate", origin: null, field, operator, operands: [] },
      typed: "",
      capabilities,
      facets: scope.readFacets(),
      presets: [],
      presetFilter: "",
    }).map((option) => ({
      id: `${WALK_ID}:${step}:${option.id}`,
      option,
      selected: isSelected(option.id),
    }));
  };

  const stop = createOptionStop(listOptions, onFocus);
  /** Focus a step as it opens, on what was chosen there before, or its first. */
  const enterStep = (): void => {
    if (isTyped()) onFocus(INPUT_ID);
    else stop.enter();
  };

  const dispatch = (action: FilterWalkAction): void => {
    walk = reduceFilterWalk(walk, action);
  };
  const drop = (): void => {
    dispatch({ type: "leave" });
    stop.drop();
  };
  /** Leave the walk, its filter dropped, back to the button that starts it. */
  const leave = (): void => {
    drop();
    onFocus(WALK_ID);
  };
  const markInvalid = (reason: string): void => {
    dispatch({ type: "invalid", reason });
    say(reason);
  };
  /** The step in words. */
  const readStepLabel = (): string => {
    const { messages, names } = scope.readWords();
    if (walk.field === null || walk.step === "field") {
      return messages.chooseField;
    }
    const label = names.readFieldLabel(walk.field);
    return walk.step === "operator"
      ? messages.chooseOperator({ label })
      : messages.chooseValue({ label });
  };

  /** Write the filter, unless the query holds it already, and close. */
  const write = (
    operator: Predicate["operator"],
    operands: Predicate["operands"],
  ): void => {
    const field = assertInvariant(walk.field, "an operator follows a field");
    const predicate = { field, operator, operands };
    const { messages, names } = scope.readWords();
    if (findStandingDraft(group.state.get(), predicate) === undefined) {
      const refusals = group.addPredicate(predicate);
      if (refusals.length > 0) {
        const reasons = refusals.map(({ reason }) => reason);
        markInvalid(messages.filterRefused({ reasons, retained: false }));
        return;
      }
      scope.sayClause(
        "clauseAdded",
        speakClause(
          { kind: "predicate", origin: null, ...predicate },
          schema,
          names,
          messages,
        ),
      );
    }
    drop();
    onAdded(predicate);
  };
  const add = (): void => {
    const { field, operator, operands, typed } = walk;
    if (walk.step !== "value" || field === null || operator === null) return;
    const { messages } = scope.readWords();
    if (!isTyped()) {
      if (operands.length > 0) write(operator, operands);
      else markInvalid(messages.filterIncomplete(false));
      return;
    }
    const read = schema.validateInput(field, typed, messages.decimalSeparator);
    if (read.status === "valid") write(operator, read.operands);
    else if (read.status === "invalid") {
      markInvalid(messages.clauseInvalid(read.reason));
    } else markInvalid(messages.filterIncomplete(false));
  };

  /** Take an option of a step that leads to the next one. */
  const moveOn = (action: FilterWalkAction, chosen: string): void => {
    dispatch(action);
    const { messages } = scope.readWords();
    say(messages.filterStepChosen({ chosen, step: readStepLabel() }));
    enterStep();
  };
  const take = ({ choice, label }: QueryBarOption): void => {
    switch (choice.kind) {
      case "field":
        moveOn({ type: "chooseField", field: choice.field }, label);
        return;
      case "operator":
        // An operator that brings its value, as presence does, completes it.
        if (choice.operands !== null) write(choice.operator, choice.operands);
        else {
          moveOn({ type: "chooseOperator", operator: choice.operator }, label);
        }
        return;
      case "value":
        dispatch({ type: "toggleValue", operand: choice.operand });
        return;
    }
  };
  /** Choose the option with an id. False where none has it. */
  const choose = (optionId: string): boolean => {
    const chosen = listOptions().find(({ id }) => id === optionId);
    if (chosen === undefined) return false;
    stop.arrive(optionId);
    take(chosen.option);
    return true;
  };
  const cancel = (): boolean => {
    if (walk.step === "closed") return false;
    leave();
    return true;
  };

  return {
    read: () =>
      presentWalk(walk, {
        ...scope.readWords(),
        definition: findDefinition(),
        options: listOptions(),
        label: readStepLabel(),
        tabStop: stop.read(),
        isTyped: isTyped(),
        isLoading: isLoading(),
      }),
    startWalk: () => {
      dispatch({ type: "open" });
      say(readStepLabel());
      enterStep();
    },
    goBack: () => {
      if (walk.step === "closed") return;
      if (walk.step === "field") {
        leave();
        return;
      }
      dispatch({ type: "back" });
      // The step returned to is said, as each step taken is.
      say(readStepLabel());
      enterStep();
    },
    choose: (optionId) => void choose(optionId),
    type: (text) => dispatch({ type: "type", text }),
    add,
    cancel,
    press: (controlId, { key, composing }: KeyPress) => {
      // An input method's Enter and Escape are for its candidate.
      if (composing) return false;
      if (key === "Escape") return cancel();
      if (controlId !== INPUT_ID) {
        return key === "Enter" || key === " "
          ? choose(controlId)
          : stop.move(controlId, key);
      }
      if (key !== "Enter") return false;
      add();
      return true;
    },
    arrive: stop.arrive,
    follow: () => {
      if (walk.step !== "closed" && !isTyped()) stop.follow();
    },
    drop,
  };
}
