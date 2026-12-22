import {
  encodeQuery,
  type Query,
  type Source,
  type SourceCapabilities,
  type SourcePage,
} from "@canonical/dataviews-core";
import { type Block, blocks } from "./collection.js";

/** What the server hands the client beside the markup. Plain JSON. */
export type Handoff = {
  readonly snapshot: { readonly query: string; readonly presentation: object };
  readonly capabilities: SourceCapabilities;
  readonly page: SourcePage<Block>;
};

const spell = ({ slice, window }: Query): string =>
  encodeQuery({ schema: blocks.schema, slice, window }).toString();

/**
 * A server-side source over GET /api/blocks, holding the page the server
 * rendered. `readDelivery` is what lets a client draw it before it observes.
 */
export default function createPageSource(handoff: Handoff): Source<Block> {
  const pages = new Map([[handoff.snapshot.query, handoff.page]]);
  return {
    capabilities: handoff.capabilities,
    readDelivery(request) {
      const page = pages.get(spell(request));
      return page === undefined ? null : { status: "succeeded", page };
    },
    execute(request, deliver) {
      const key = spell(request);
      const held = pages.get(key);
      if (held !== undefined) {
        deliver({ status: "succeeded", page: held });
        return () => {};
      }
      const aborter = new AbortController();
      fetch(`/api/blocks?${key}`, { signal: aborter.signal })
        .then((response) => response.json())
        .then((page: SourcePage<Block>) => {
          pages.set(key, page);
          deliver({ status: "succeeded", page });
        })
        .catch((error: unknown) => {
          if (!aborter.signal.aborted) {
            deliver({
              status: "failed",
              failure: { reason: String(error), cause: error, transient: true },
            });
          }
        });
      return () => aborter.abort();
    },
  };
}
