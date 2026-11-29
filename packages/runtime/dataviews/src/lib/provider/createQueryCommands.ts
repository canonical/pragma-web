import { isClauseReplaced, readWithheld } from "../coordinator/index.js";
import type { HistoryMode } from "../navigation/index.js";
import {
  applyQueryCommand,
  type Query,
  type QueryCommand,
} from "../query/index.js";
import type { QueryIssue, SourceRefusal } from "../result/index.js";
import type { RowRecord } from "../rows/index.js";
import { listQueryRefusals } from "../source/index.js";
import listIncurredRefusals from "./listIncurredRefusals.js";
import readCommandCause from "./readCommandCause.js";
import type {
  AdoptionCause,
  QueryCommands,
  QueryCommandsConfig,
  TransitionCause,
} from "./types.js";

/** What every applied command answers with: no refusal, one frozen list. */
const NO_REFUSALS: readonly SourceRefusal[] = Object.freeze([]);

/**
 * Create the provider's query path: the refusal check every command and
 * every request goes through, the command boundary, and the two moves the
 * ports make — adopting an authoritative query and asking again.
 *
 * A command is applied as a coherent transition: refused at the boundary
 * when it would make the query one the source cannot execute — nothing
 * published, requested or written — and dispatched otherwise. Only the
 * refusals the command itself incurs count: a query already carrying a
 * clause the source refuses, adopted from a saved view or a link, still
 * takes the command that removes it, and any other that does not add to
 * its trouble. A command the grammar rejects is a programmer error and
 * throws.
 *
 * Every move is announced as a transition once its state is published:
 * what moved the query, the saved view open beside it, and how the move
 * enters history, by the policy. An adoption that moves only the open view
 * — a view opened over the query already in force — is a move too.
 *
 * @note Impure by design: every accepted command moves the coordinator,
 * publishes its state and announces the transition.
 */
export default function createQueryCommands<TRow extends object = RowRecord>(
  config: QueryCommandsConfig<TRow>,
): QueryCommands {
  const {
    coordinator,
    capabilities,
    source,
    publish,
    transitions,
    history: policy,
    view: openView,
  } = config;

  /**
   * Announce the move the published state made, entering history as
   * `history` says or, left out, as the policy does.
   */
  const announceTransition = (
    cause: TransitionCause,
    history: HistoryMode | null = policy[cause],
  ): void => {
    const { slice, window } = coordinator.state;
    transitions.set({
      query: { slice, window },
      cause,
      history,
    });
  };

  /** Publish the state the coordinator reached, then announce the move. */
  const announce = (cause: TransitionCause, history?: HistoryMode): void => {
    publish();
    announceTransition(cause, history);
  };

  const listRefusals = (query: Query): readonly SourceRefusal[] => {
    const declared = listQueryRefusals(capabilities, query);
    if (declared.length > 0) {
      // The source's own check reads state that a refused request never
      // reaches; asking it about one would be asking a question it has no
      // answer for.
      return declared;
    }
    const own = source.listRefusals?.(query) ?? NO_REFUSALS;
    // Copied for the same reason a delivered page is: what a source hands
    // over reaches published state, and must not move under it afterwards.
    return own.length === 0 ? NO_REFUSALS : Object.freeze([...own]);
  };

  return {
    listRefusals,
    applyCommand(
      next: QueryCommand,
      history?: HistoryMode,
    ): readonly SourceRefusal[] {
      const { slice, window } = coordinator.state;
      const applied = applyQueryCommand(slice, window, next);
      if (applied.status === "rejected") {
        throw new Error(applied.reason);
      }
      // A command replacing a refused clause of the link moves the query
      // even when the slice stays: the clause no longer stands.
      const replaces = readWithheld(coordinator.state).some((issue) =>
        isClauseReplaced(next, issue),
      );
      if (!applied.sliceChanged && !applied.windowChanged && !replaces) {
        return NO_REFUSALS;
      }
      // The query the command starts from is checked only when the one it
      // produces is refused at all — the rare path.
      const after = listRefusals({
        slice: applied.slice,
        window: applied.window,
      });
      const incurred =
        after.length === 0
          ? after
          : listIncurredRefusals(listRefusals({ slice, window }), after);
      if (incurred.length > 0) {
        return incurred;
      }
      // Applied above to a copy, and here for real: the same command over
      // the same state, so what moved there moves here and issues a request.
      coordinator.dispatch(next);
      announce(readCommandCause(next), history);
      return NO_REFUSALS;
    },
    adopt(
      query: Query,
      cause: AdoptionCause,
      view: string | null,
      withheld?: readonly QueryIssue[],
    ): string | null {
      const before = coordinator.state;
      const requestId = coordinator.adopt(query, withheld);
      const viewMoved = view !== openView.get();
      // Withheld, an adoption issues no request and still moves the state.
      if (coordinator.state === before && !viewMoved) {
        return null;
      }
      // The adopted state is published before the view moves, so anything
      // hearing the view move reads the query it came with, never the one it
      // replaced. The view moves before the transition, so the one transition
      // carries both — what the saved views follow — and the location is
      // written once.
      publish();
      if (viewMoved) {
        openView.set(view);
      }
      announceTransition(cause);
      return requestId;
    },
    refresh(): string {
      const requestId = coordinator.refresh();
      publish();
      return requestId;
    },
  };
}
