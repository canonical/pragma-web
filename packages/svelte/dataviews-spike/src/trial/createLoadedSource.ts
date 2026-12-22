import type {
  Query,
  RowRecord,
  Source,
  SourceCapabilities,
  SourceDelivery,
  SourcePage,
  SourceRequest,
} from "@canonical/dataviews-core";

/** One page somebody else loaded, with the query it answers. */
export type LoadedPage<TRow extends object = RowRecord> = {
  readonly query: Query;
  readonly page: SourcePage<TRow>;
};

export type LoadedSource<TRow extends object = RowRecord> = Source<TRow> & {
  /** Take the next loaded page; a request waiting for its query is answered. */
  readonly accept: (loaded: LoadedPage<TRow>) => void;
};

/** A query as text. The core has `spellQueryKey`, which it does not export. */
const spell = ({ slice, window }: Query): string =>
  JSON.stringify([
    slice.filter,
    slice.search || null,
    slice.sort,
    slice.group,
    window.page,
    window.size,
    window.cursor,
  ]);

/**
 * A source that fetches nothing: its page is handed in, by a load function,
 * another framework's loader or the page's own markup. A request the held
 * page answers is delivered within the call; any other waits for `accept`.
 */
export default function createLoadedSource<
  TRow extends object = RowRecord,
>(config: {
  readonly capabilities: SourceCapabilities;
  readonly loaded: LoadedPage<TRow>;
  /** Load the page shown again: what `provider.refresh()` asks for. */
  readonly reload?: () => void;
}): LoadedSource<TRow> {
  const { capabilities, reload } = config;
  let held = config.loaded;
  /** The request the held page last answered: repeated, it is a refresh. */
  let shownTo: string | null = null;
  const waiting = new Map<
    SourceRequest,
    (delivery: SourceDelivery<TRow>) => void
  >();
  const answer = (request: SourceRequest): SourceDelivery<TRow> | null => {
    if (spell(request) !== spell(held.query)) {
      shownTo = null;
      return null;
    }
    shownTo ??= request.requestId;
    return { status: "succeeded", page: held.page };
  };
  return {
    capabilities,
    readDelivery: answer,
    execute(request, deliver) {
      waiting.set(request, deliver);
      const isShown = shownTo !== null && shownTo !== request.requestId;
      const delivery = answer(request);
      if (delivery !== null && isShown && reload !== undefined) {
        reload();
      } else if (delivery !== null) {
        deliver(delivery);
      }
      return () => {
        waiting.delete(request);
      };
    },
    accept(loaded) {
      if (loaded === held) return;
      held = loaded;
      shownTo = null;
      for (const [request, deliver] of [...waiting]) {
        const delivery = answer(request);
        if (delivery !== null) deliver(delivery);
      }
    },
  };
}
