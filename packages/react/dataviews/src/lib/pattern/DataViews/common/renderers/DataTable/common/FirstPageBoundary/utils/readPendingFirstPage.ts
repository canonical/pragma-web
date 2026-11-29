import type {
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";

/** The promise held per provider, and the request it waits on. */
type Held = { readonly requestId: string; readonly answer: Promise<void> };

const held = new WeakMap<object, Held>();

/**
 * A promise that settles once the provider's first page stops pending, or
 * null when no request for it is in flight. One promise per provider and
 * request, so a retried render reads the one it suspended on. It listens
 * to the state until it settles, and to nothing after.
 *
 * @note Impure: holds one promise per provider in a module cache, and
 * subscribes to its state while the page pends.
 */
export default function readPendingFirstPage(
  provider: Pick<
    DataViewsProvider<readonly SchemaFieldDefinition[], object>,
    "state"
  >,
): Promise<void> | null {
  const { result, pendingRequestId } = provider.state.get();
  if (result.status !== "pending" || pendingRequestId === null) {
    return null;
  }
  const current = held.get(provider);
  if (current?.requestId === pendingRequestId) {
    return current.answer;
  }
  const answer = new Promise<void>((settle) => {
    const stop = provider.state.subscribe(() => {
      if (provider.state.get().result.status !== "pending") {
        stop();
        settle();
      }
    });
  });
  held.set(provider, { requestId: pendingRequestId, answer });
  return answer;
}
