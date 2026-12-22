import { spellQueryKey } from "../query/index.js";
import type { Query } from "../query/index.js";
import type { SourceDelivery, SourcePage } from "../result/index.js";
import type { RowRecord } from "../rows/index.js";
import copyCapabilities from "./copyCapabilities.js";
import resolveErrorDelivery from "./resolveErrorDelivery.js";
import type { Source, SourceCapabilities, SourceRequest } from "./types.js";

export type LoadedAnswer<TRow extends object = RowRecord> =
  | { readonly query: Query; readonly page: SourcePage<TRow> }
  | { readonly query: Query; readonly failure: string };

/** Prototype for DVB10. */
/** The source, and where the next answer goes. */
export type LoadedSource<TRow extends object = RowRecord> = Source<TRow> & {
  readonly accept: (answer: LoadedAnswer<TRow>) => void;
};

export default function createLoadedSource<
  TRow extends object = RowRecord,
>(config: {
  readonly capabilities?: SourceCapabilities | undefined;
  readonly source?: Source<TRow> | undefined;
  readonly loaded: LoadedAnswer<TRow>;
  /** Settles once the framework has loaded again: what tells a refresh apart from one that never ends. */
  readonly reload?: (() => Promise<unknown>) | undefined;
}): Source<TRow> & { readonly accept: (answer: LoadedAnswer<TRow>) => void } {
  type Held = { readonly key: string; readonly delivery: SourceDelivery<TRow> };
  type Waiting = { readonly key: string; answered: boolean };
  const read = (answer: LoadedAnswer<TRow>): Held => ({
    key: spellQueryKey(answer.query),
    delivery:
      "page" in answer
        ? { status: "succeeded", page: answer.page }
        : {
            status: "failed",
            failure: { reason: answer.failure, cause: null, transient: null },
          },
  });
  const own = config.source;
  const capabilities = own?.capabilities ?? config.capabilities;
  if (capabilities === undefined) throw new Error("capabilities, or a source");
  let last = config.loaded;
  /** The answer held; null once an own source was asked, which knows better. */
  let held: Held | null = read(last);
  const waiting = new Map<(d: SourceDelivery<TRow>) => void, Waiting>();

  /** End a request the reload left unanswered. */
  const settle = (
    deliver: (d: SourceDelivery<TRow>) => void,
    { key, answered }: Waiting,
  ): void => {
    if (answered || !waiting.has(deliver)) return;
    if (held?.key === key) {
      deliver(held.delivery);
      return;
    }
    deliver(
      resolveErrorDelivery(
        new Error("The page loaded is not the one asked for", {
          cause: `asked for ${key}, loaded ${held?.key}`,
        }),
        undefined,
      ),
    );
  };
  return {
    capabilities: copyCapabilities(capabilities),
    ...(own?.listRefusals === undefined
      ? {}
      : { listRefusals: own.listRefusals }),
    ...(own?.runAction === undefined ? {} : { runAction: own.runAction }),
    readDelivery: (request) =>
      spellQueryKey(request) === held?.key && request.refresh !== true
        ? held.delivery
        : null,
    execute(request: SourceRequest, deliver) {
      const key = spellQueryKey(request);
      if (
        own !== undefined &&
        (key !== held?.key || request.refresh === true)
      ) {
        held = null;
        return own.execute(request, deliver);
      }
      const entry: Waiting = { key, answered: false };
      waiting.set(deliver, entry);
      if (request.refresh === true && config.reload !== undefined) {
        Promise.resolve()
          .then(config.reload)
          .then(
            () => settle(deliver, entry),
            (error: unknown) => {
              if (!entry.answered && waiting.has(deliver)) {
                deliver(resolveErrorDelivery(error, undefined));
              }
            },
          );
      } else if (key === held?.key) {
        entry.answered = true;
        deliver(held.delivery);
      }
      return () => {
        waiting.delete(deliver);
      };
    },
    accept(answer) {
      if (answer === last) return;
      last = answer;
      held = read(answer);
      for (const [deliver, entry] of [...waiting]) {
        if (entry.key !== held.key) continue;
        entry.answered = true;
        deliver(held.delivery);
      }
    },
  };
}
