/** A source of one's own over an endpoint. */
import type { Source, SourceCapabilities } from "@canonical/dataviews-core";
import type { Machine } from "./machines.js";

/** What the machines' endpoint can do with a query. */
export const capabilities: SourceCapabilities = {
  filter: { hostname: ["contains"], status: ["isAny", "isNone"] },
  search: { fields: ["hostname"] },
  sort: {
    fields: ["hostname"],
    terms: 1,
    default: [],
    tiebreak: "opaque",
    empties: {},
    collation: null,
  },
  group: { fields: [], levels: 0, summaries: "none", collapse: false },
  counts: { pageable: "exact", matched: "exact" },
  pagination: { kind: "offset" },
  selection: { scope: "explicit" },
  facets: [],
  actions: {},
};

type Delivery = NonNullable<ReturnType<Source<Machine>["readDelivery"]>>;

/**
 * Fetches each page. `readHeld` says what is already held for a request, such
 * as what a server sent with the page: it is drawn at once, with no call.
 */
export const createMachinesSource = (
  readHeld: Source<Machine>["readDelivery"] = () => null,
): Source<Machine> => ({
  capabilities,
  readDelivery: readHeld,
  execute: (request, deliver) => {
    const stopping = new AbortController();
    const load = async () => {
      const response = await fetch("/api/machines", {
        method: "POST",
        body: JSON.stringify(request),
        signal: stopping.signal,
      });
      const delivery: Delivery = await response.json();
      deliver(delivery);
    };
    void load();
    return () => stopping.abort();
  },
});
