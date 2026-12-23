import { listFieldConjuncts, speakClause } from "../clauses/index.js";
import type { MachineScope } from "../machine/index.js";
import {
  areListsEqual,
  arePredicatesEqual,
  type Predicate,
} from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";
import type { FilterCommand, FilterControl, TypedInput } from "./types.js";

/** What the quick filters write, and what is typed until it is written. */
type FilterEdits = {
  /** Run a control's command, and say what became of the field's clauses. */
  readonly run: (field: string, command: FilterCommand) => void;
  readonly readTyped: (controlId: string) => TypedInput | null;
  readonly type: (controlId: string, text: string, readable: boolean) => void;
  readonly dropTyped: (controlId: string) => void;
  /** Apply what is typed in an input, or say why it cannot apply. */
  readonly commitTyped: (control: FilterControl) => void;
};

/**
 * Create the quick filters' edits: what each command writes to the query,
 * the text typed until it applies, and what is said of both.
 *
 * @note Impure: holds the text typed in each input.
 *
 * @param scope - The query group, the schema, the words and the voice.
 * @returns The edits.
 */
export default function createFilterEdits(scope: MachineScope): FilterEdits {
  const { group, schema, readWords } = scope;
  const typed = new Map<string, TypedInput>();

  const listPredicates = (field: string): readonly Predicate[] =>
    listFieldConjuncts(group.state.get(), field).map(
      ({ predicate }) => predicate,
    );
  const write = (command: FilterCommand): readonly SourceRefusal[] =>
    command.kind === "setPredicate"
      ? group.setPredicate(command.predicate, command.nth)
      : group.editPredicates(command);
  const speak = (predicates: readonly Predicate[]): string => {
    const { names, messages } = readWords();
    return predicates
      .map((predicate) =>
        speakClause(
          { kind: "predicate", origin: null, ...predicate },
          schema,
          names,
          messages,
        ),
      )
      .join(", ");
  };

  /** Say what the field's clauses became, with the count as it lands. */
  const sayChange = (
    before: readonly Predicate[],
    after: readonly Predicate[],
  ): void => {
    if (areListsEqual(before, after, arePredicatesEqual)) return;
    const kind =
      before.length === 0
        ? "clauseAdded"
        : after.length === 0
          ? "clauseRemoved"
          : "clauseChanged";
    scope.sayClause(kind, speak(after.length === 0 ? before : after));
  };

  const run: FilterEdits["run"] = (field, command) => {
    const before = listPredicates(field);
    const refusals = write(command);
    if (refusals.length > 0) {
      scope.sayRefusals(refusals);
      return;
    }
    sayChange(before, listPredicates(field));
  };

  return {
    run,
    readTyped: (controlId) => typed.get(controlId) ?? null,
    type: (controlId, text, readable) => {
      typed.set(controlId, { text, readable, fault: null });
    },
    dropTyped: (controlId) => {
      typed.delete(controlId);
    },
    commitTyped: ({ id, field, act }) => {
      const entry = typed.get(id);
      if (act.kind !== "input" || entry === undefined) return;
      const { operator, standing } = act;
      const { messages } = readWords();
      const retained = standing !== null;
      const text = entry.text.trim();
      const fail = (fault: string): void => {
        typed.set(id, { ...entry, fault });
        scope.say(fault);
      };
      if (text === "" && entry.readable) {
        typed.delete(id);
        if (standing !== null) {
          run(field, {
            kind: "editPredicates",
            remove: [standing.ref],
            add: [],
          });
        }
        return;
      }
      const read = schema.validateInput(field, text, messages.decimalSeparator);
      if (read.status === "invalid") {
        const reasons = [messages.clauseInvalid(read.reason)];
        fail(messages.filterRefused({ reasons, retained }));
        return;
      }
      if (read.status !== "valid") {
        fail(messages.filterIncomplete(retained));
        return;
      }
      typed.delete(id);
      const predicate = { field, operator, operands: read.operands };
      run(field, { kind: "setPredicate", predicate });
    },
  };
}
