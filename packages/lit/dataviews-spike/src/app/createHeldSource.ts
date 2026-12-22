import {
  encodeQuery,
  type Query,
  type Source,
  type SourceCapabilities,
  type SourceDelivery,
  type SourcePage,
} from "@canonical/dataviews-core";
import { type Cve, cves } from "./cves.js";

export const spellQuery = (query: Query): string =>
  encodeQuery({
    schema: cves.schema,
    slice: query.slice,
    window: query.window,
  }).toString();

/** The page a server rendered, with the query it answers. */
export type HeldPage = {
  readonly query: string;
  readonly page: SourcePage<Cve>;
};

/**
 * A source over the page's own endpoint that already holds the page the
 * server drew. `readDelivery` hands it over before anything observes the
 * provider, so the hydrating render draws rows; `execute` answers it once
 * without a request. The core has no such source: see question 6.
 */
export default function createHeldSource(
  endpoint: string,
  capabilities: SourceCapabilities,
  held: HeldPage | null,
): Source<Cve> {
  const read = (query: Query): SourceDelivery<Cve> | null =>
    held !== null && held.query === spellQuery(query)
      ? { status: "succeeded", page: held.page }
      : null;
  return {
    capabilities,
    readDelivery: read,
    execute(request, deliver) {
      const known = read(request);
      if (known !== null) {
        deliver(known);
        return () => {};
      }
      const abort = new AbortController();
      fetch(`${endpoint}?${spellQuery(request)}`, { signal: abort.signal })
        .then((response) => response.json() as Promise<SourcePage<Cve>>)
        .then((page) => deliver({ status: "succeeded", page }))
        .catch((error: unknown) => {
          if (!abort.signal.aborted) {
            deliver({
              status: "failed",
              failure: { reason: String(error), cause: error, transient: true },
            });
          }
        });
      return () => abort.abort();
    },
  };
}
