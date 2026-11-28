import type { SourceDelivery } from "@canonical/dataviews-core";
import { buildPage } from "@canonical/dataviews-core/testing";
import { MACHINE_CAPABILITIES } from "./machines.js";
import type { Machine, WarmingSource } from "./types.js";

/**
 * A machine source over a data library's cache, cold until warmed: cold, it
 * reads nothing within a call and its executions wait; warmed, it reads
 * `rows` within the call and answers every execution still waiting.
 */
export default function createWarmingSource(
  rows: readonly Machine[],
): WarmingSource {
  const page: SourceDelivery<Machine> = {
    status: "succeeded",
    page: buildPage(rows),
  };
  const waiting: ((delivery: SourceDelivery<Machine>) => void)[] = [];
  let warmed = false;
  return {
    source: {
      capabilities: MACHINE_CAPABILITIES,
      readDelivery: () => (warmed ? page : null),
      execute: (_request, deliver) => {
        if (warmed) {
          deliver(page);
          return () => {};
        }
        waiting.push(deliver);
        return () => {
          const at = waiting.indexOf(deliver);
          if (at !== -1) {
            waiting.splice(at, 1);
          }
        };
      },
    },
    warm: () => {
      warmed = true;
      for (const deliver of waiting.splice(0)) {
        deliver(page);
      }
    },
  };
}
