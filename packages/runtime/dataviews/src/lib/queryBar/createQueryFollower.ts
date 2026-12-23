import { arePredicatesEqual, listConjuncts } from "../query/index.js";
import { ENTRY_ID } from "./constants.js";
import readContradictionId from "./readContradictionId.js";
import type {
  EditSession,
  PredicateDraft,
  QueryBarScope,
  QueryBarView,
} from "./types.js";

/** What moved the query without the reader editing it here. */
const OUTSIDE_CAUSES: ReadonlySet<string> = new Set([
  "adopt",
  "view",
  "revert",
  "reset",
]);

/** What the bar takes in as the query moves under it. */
type QueryFollower = {
  /** Take in the query as it stands; what was missed is not said. */
  readonly followQuery: (config: { readonly isMissed: boolean }) => void;
  /** End the edit where Back, a view or a reset moved the query. */
  readonly followTransition: () => void;
  /** Say each contradiction nobody was told of yet. */
  readonly sayContradictions: () => void;
};

/**
 * Create what the bar takes in as the query moves under it: the open clause
 * goes with its conjunct, the tab stop with its chip, and a contradiction
 * that is new is said once.
 *
 * @note Impure: remembers the transition, the search and the contradictions
 * it took in last.
 *
 * @param scope - The query group, the words and the voice.
 * @param editing - The edit under way.
 * @param view - Finds the control that holds the tab stop.
 * @param isCommanding - Whether a command is under way, which closes the
 * clause it wrote itself.
 * @returns The follower.
 */
export default function createQueryFollower(
  scope: QueryBarScope,
  editing: EditSession,
  view: QueryBarView,
  isCommanding: () => boolean,
): QueryFollower {
  const { group, host } = scope;
  const listContradictionIds = (): ReadonlySet<string> =>
    new Set(scope.listContradictions().map(readContradictionId));
  let said = listContradictionIds();
  /** Whether the query moved since its contradictions were said. */
  let hasMoved = false;
  let search = group.state.get().slice.search ?? "";
  let transition = host.transitions.get();

  const isStanding = ({
    ref,
    held,
  }: NonNullable<PredicateDraft["origin"]>): boolean => {
    const { slice } = group.state.get();
    const standing = listConjuncts(slice, ref.field, ref.operator).at(ref.nth);
    return standing !== undefined && arePredicatesEqual(standing, held);
  };

  const sayContradictions = (): void => {
    if (!hasMoved) return;
    hasMoved = false;
    const { names, messages } = scope.readWords();
    const standing = scope.listContradictions();
    for (const contradiction of standing) {
      if (said.has(readContradictionId(contradiction))) continue;
      const label = names.readFieldLabel(contradiction.field);
      scope.say(messages.queryContradiction({ label }));
    }
    said = new Set(standing.map(readContradictionId));
  };

  return {
    sayContradictions,
    followTransition: () => {
      const last = host.transitions.get();
      if (last === transition) return;
      transition = last;
      const isOutside = last !== null && OUTSIDE_CAUSES.has(last.cause);
      if (isOutside && editing.read().draft !== null) {
        editing.dispatch({ type: "close", item: ENTRY_ID, focus: null });
      }
    },
    followQuery: ({ isMissed }) => {
      const { draft, text, activeItem } = editing.read();
      // Observing again takes in what was missed inside a command of its own.
      const isSettled = isMissed || !isCommanding();
      const origin = draft?.kind === "predicate" ? draft.origin : null;
      if (isSettled && origin !== null && !isStanding(origin)) {
        editing.dispatch({ type: "close", item: ENTRY_ID, focus: null });
      }
      const applied = group.state.get().slice.search ?? "";
      if (editing.isSearchOnly() && applied !== search && text === search) {
        editing.dispatch({ type: "typeText", text: applied });
      }
      search = applied;
      if (isSettled && view.findControl(activeItem) === null) {
        editing.dispatch({ type: "moveStop", item: ENTRY_ID });
      }
      hasMoved = true;
      if (isMissed) said = listContradictionIds();
      else if (!isCommanding()) sayContradictions();
    },
  };
}
