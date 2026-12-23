import { createChannel, protectChannel } from "../observable/index.js";
import type {
  DataViewsStore,
  QueryState,
  ResultGroupState,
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

  let result: ResultGroupState<TRow> | null = null;
  const readResult = (): ResultGroupState<TRow> => {
    const {
      generation,
      result: outcome,
      resultMatchesQuery,
      pendingRequestId,
    } = state.get();
    const model = rows.get();
    if (
      result?.generation !== generation ||
      result.outcome !== outcome ||
      result.rows !== model ||
      result.resultMatchesQuery !== resultMatchesQuery ||
      result.pendingRequestId !== pendingRequestId
    ) {
      result = Object.freeze({
        generation,
        outcome,
        rows: model,
        resultMatchesQuery,
        pendingRequestId,
      });
    }
    return result;
  };

  const queryState = createChannel(readQuery(), { batch });
  const resultState = createChannel(readResult(), { batch });
  const selectionState = createChannel(selection.state.get(), { batch });
  const preferencesState = createChannel(presentation.state.get(), { batch });

  const commit = (): void => {
    queryState.set(readQuery());
    resultState.set(readResult());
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
    result: Object.freeze({ state: protectChannel(resultState) }),
    reset: withCommit(config.reset),
    listChanges: config.listChanges,
    readSnapshot: config.readSnapshot,
    listResetRefusals: config.listResetRefusals,
    spellResetHref: config.spellResetHref,
  });
}
