import type { Source, SourceDelivery } from "../../../src/lib/index.js";
import createMachineSource from "./createMachineSource.js";
import type { Machine } from "./types.js";

/** A delivery with its counts unknown; one that is not a page as it is. */
const omitCounts = (
  delivery: SourceDelivery<Machine>,
): SourceDelivery<Machine> => {
  if (delivery.status !== "succeeded") {
    return delivery;
  }
  const unknown = { kind: "unknown" } as const;
  return {
    status: "succeeded",
    page: {
      ...delivery.page,
      counts: { pageable: unknown, matched: unknown },
    },
  };
};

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
    readDelivery: (request) => {
      const held = source.readDelivery(request);
      return held === null ? null : omitCounts(held);
    },
    execute: (request, deliver) =>
      source.execute(request, (delivery) => deliver(omitCounts(delivery))),
  };
}
