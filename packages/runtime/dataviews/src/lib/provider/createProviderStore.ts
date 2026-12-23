import { createChannel, protectChannel } from "../observable/index.js";
import type {
  AnswerState,
  DataViewsStore,
  QueryState,
} from "../store/index.js";
import type { ProviderStoreConfig } from "./types.js";

/**
 * Create a provider's store: one channel per group, projected from the
 * parts it reads, and its commands, each run as one commit.
 *
 * @note Impure: subscribes to the parts it projects for as long as the
 * provider lives, and publishes each commit.
 */
export default function createProviderStore<TRow extends object>(
  config: ProviderStoreConfig<TRow>,
): DataViewsStore<TRow> {
  const { batch, state, view, refused, rows, selection, presentation } = config;

  /** A command run as one commit, answering what the command answers. */
  const withCommit =
    <TArgs extends readonly unknown[], TResult>(
      command: (...args: TArgs) => TResult,
    ) =>
    (...args: TArgs): TResult =>
      batch.run(() => command(...args));

  let query: QueryState | null = null;
  const readQuery = (): QueryState => {
    const { slice, window } = state.get();
    const open = view.get();
    const issues = refused.get();
    if (
      query?.slice !== slice ||
      query.window !== window ||
      query.view !== open ||
      query.refused !== issues
    ) {
      query = Object.freeze({ slice, window, view: open, refused: issues });
    }
    return query;
  };

  let answer: AnswerState<TRow> | null = null;
  const readAnswer = (): AnswerState<TRow> => {
    const { generation, result, resultMatchesQuery, pendingRequestId } =
      state.get();
    const model = rows.get();
    if (
      answer?.generation !== generation ||
      answer.result !== result ||
      answer.rows !== model ||
      answer.resultMatchesQuery !== resultMatchesQuery ||
      answer.pendingRequestId !== pendingRequestId
    ) {
      answer = Object.freeze({
        generation,
        result,
        rows: model,
        resultMatchesQuery,
        pendingRequestId,
      });
    }
    return answer;
  };

  const queryState = createChannel(readQuery(), { batch });
  const answerState = createChannel(readAnswer(), { batch });
  const selectionState = createChannel(selection.state.get(), { batch });
  const preferencesState = createChannel(presentation.state.get(), { batch });

  const commit = (): void => {
    queryState.set(readQuery());
    answerState.set(readAnswer());
    selectionState.set(selection.state.get());
    preferencesState.set(presentation.state.get());
  };
  for (const part of [
    state,
    view,
    refused,
    rows,
    selection.state,
    presentation.state,
  ]) {
    part.subscribe(() => {
      batch.run(commit);
    });
  }

  const { commands } = config;
  return Object.freeze({
    query: Object.freeze({
      state: protectChannel(queryState),
      setSearch: withCommit(commands.setSearch),
      setSort: withCommit(commands.setSort),
      setGroup: withCommit(commands.setGroup),
      setCollapsed: withCommit(commands.setCollapsed),
      navigateWindow: withCommit(commands.navigateWindow),
      setPredicate: withCommit(commands.setPredicate),
      addPredicate: withCommit(commands.addPredicate),
      removePredicate: withCommit(commands.removePredicate),
      editPredicates: withCommit(commands.editPredicates),
      clear: withCommit(commands.clear),
      listRefusals: commands.listRefusals,
      spellHref: commands.spellHref,
    }),
    preferences: Object.freeze({
      state: protectChannel(preferencesState),
      arrange: withCommit(presentation.arrange),
      refresh: withCommit(presentation.refresh),
    }),
    selection: Object.freeze({
      state: protectChannel(selectionState),
      toggle: withCommit(selection.toggle),
      set: withCommit(selection.set),
      add: withCommit(selection.add),
      remove: withCommit(selection.remove),
      clear: withCommit(selection.clear),
    }),
    answer: Object.freeze({ state: protectChannel(answerState) }),
    reset: withCommit(config.reset),
    listChanges: config.listChanges,
    readSnapshot: config.readSnapshot,
    listResetRefusals: config.listResetRefusals,
  });
}
