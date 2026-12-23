import { spellQueryKey } from "../query/index.js";
import type { SourceDelivery } from "../result/index.js";
import type { RowRecord } from "../rows/index.js";
import copyCapabilities from "./copyCapabilities.js";
import resolveErrorDelivery from "./resolveErrorDelivery.js";
import type {
  LoadedAnswer,
  LoadedSource,
  LoadedSourceConfig,
  SourceRequest,
} from "./types.js";

/** One loaded answer as a source delivers it, under its query's key. */
type HeldAnswer<TRow extends object> = {
  readonly key: string;
  readonly delivery: SourceDelivery<TRow>;
};

/** One request nobody released, which an answer to its query reaches. */
type LiveRequest<TRow extends object> = {
  readonly key: string;
  readonly deliver: (delivery: SourceDelivery<TRow>) => void;
  /** Whether an answer reached it: a reload that ends owes it nothing. */
  answered: boolean;
};

/** Read a loaded answer as the delivery it makes, and the query it is for. */
const readAnswer = <TRow extends object>(
  answer: LoadedAnswer<TRow>,
): HeldAnswer<TRow> => ({
  key: spellQueryKey(answer.query),
  delivery:
    "page" in answer
      ? { status: "succeeded", page: answer.page }
      : {
          status: "failed",
          failure: { reason: answer.failure, cause: null, transient: null },
        },
});

/**
 * Create a source over answers somebody else loads: the application loads a
 * page for the query in its address, on a server or in its router, and hands
 * it over. An answer is for a request when their queries have one key, as
 * `spellQueryKey` spells it. The source holds the last answer: it is drawn at
 * once wherever its query is asked for, and any other query waits until its
 * own answer is accepted.
 *
 * A refresh is always asked: it runs `reload`, even while a first load is
 * still on its way. What `reload` brings through `accept` ends it; a reload
 * that ends with nothing for the query answers with the page held when that
 * is the query's, and fails otherwise, naming both queries. An answer that
 * comes after such a failure is still delivered.
 *
 * @note Impure: holds the last answer and the requests waiting for one, and a
 * refresh runs the application's loader.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createLoadedSource<TRow extends object = RowRecord>(
  config: LoadedSourceConfig<TRow>,
): LoadedSource<TRow> {
  const { reload } = config;
  let last = config.loaded;
  let held = readAnswer(last);
  const live = new Set<LiveRequest<TRow>>();

  /** The answer held, where it is for the request and no reload is asked. */
  const readHeld = (request: SourceRequest): SourceDelivery<TRow> | null =>
    held.key === spellQueryKey(request) &&
    !(request.refresh && reload !== undefined)
      ? held.delivery
      : null;

  /** Load again for one request, and end it where the reload left it open. */
  const loadAgain = async (
    request: LiveRequest<TRow>,
    load: () => Promise<unknown>,
  ): Promise<void> => {
    let ending: SourceDelivery<TRow>;
    try {
      await load();
      ending =
        held.key === request.key
          ? held.delivery
          : resolveErrorDelivery(
              new Error("the page loaded is not the one asked for", {
                cause: `asked for ${request.key}, loaded ${held.key}`,
              }),
              undefined,
            );
    } catch (error) {
      ending = resolveErrorDelivery(error, undefined);
    }
    if (live.has(request) && !request.answered) {
      request.deliver(ending);
    }
  };

  return {
    capabilities: copyCapabilities(config.capabilities),
    readDelivery: readHeld,
    execute(request, deliver) {
      const waiting: LiveRequest<TRow> = {
        key: spellQueryKey(request),
        deliver,
        answered: false,
      };
      live.add(waiting);
      const delivery = readHeld(request);
      if (delivery !== null) {
        waiting.answered = true;
        deliver(delivery);
      } else if (request.refresh && reload !== undefined) {
        void loadAgain(waiting, reload);
      }
      return () => {
        live.delete(waiting);
      };
    },
    accept(answer) {
      if (answer === last) {
        // Handed over again, as a component drawn twice does.
        return;
      }
      last = answer;
      held = readAnswer(answer);
      for (const request of [...live]) {
        // An earlier delivery may have released this one.
        if (live.has(request) && request.key === held.key) {
          request.answered = true;
          request.deliver(held.delivery);
        }
      }
    },
  };
}
