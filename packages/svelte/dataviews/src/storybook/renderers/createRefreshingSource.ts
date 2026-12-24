import type { Source } from "@canonical/dataviews-core";
import {
  createMachineSource,
  type Machine,
} from "@canonical/dataviews-core/testing";

/**
 * Build a source over the machines that answers the opening query and holds
 * every other, so a story can show what stands while an answer is awaited.
 *
 * @returns The source.
 */
export default function createRefreshingSource(): Source<Machine> {
  const source = createMachineSource();
  let opening: string | undefined;
  return {
    ...source,
    execute: (request, deliver) => {
      const slice = JSON.stringify(request.slice);
      opening ??= slice;
      return slice === opening
        ? source.execute(request, deliver)
        : () => undefined;
    },
  };
}
