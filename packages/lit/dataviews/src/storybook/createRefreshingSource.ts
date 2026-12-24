import type { Source } from "@canonical/dataviews-core";
import {
  createMachineSource,
  type Machine,
} from "@canonical/dataviews-core/testing";

/**
 * The machines, answering the opening query and holding every other: what
 * a part shows while its next answer is on its way, for as long as a story
 * or a test looks. Story-only.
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
