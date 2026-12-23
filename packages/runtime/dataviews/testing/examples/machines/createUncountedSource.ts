import type { Source } from "../../../src/lib/index.js";
import createMachineSource from "./createMachineSource.js";
import type { Machine } from "./types.js";

/**
 * A source that pages without counting, as many backends do: it declares no
 * total and publishes none, so nothing can offer a last page. Over every
 * machine by default, or over the source given.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createUncountedSource(
  source: Source<Machine> = createMachineSource(),
): Source<Machine> {
  const counts = {
    pageable: "unknown",
    matched: "unknown",
  } as const;
  return {
    capabilities: { ...source.capabilities, counts },
    execute: (request, deliver) =>
      source.execute(request, (delivery) => {
        if (delivery.status !== "succeeded") {
          deliver(delivery);
          return;
        }
        const unknown = { kind: "unknown" } as const;
        deliver({
          status: "succeeded",
          page: {
            ...delivery.page,
            counts: { pageable: unknown, matched: unknown },
          },
        });
      }),
  };
}
