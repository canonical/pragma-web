import type { Source } from "@canonical/dataviews-core";
import {
  type ApiScenario,
  createRestMachineSource,
  type Machine,
} from "@canonical/dataviews-core/testing";
import { QueryClient, QueryObserver } from "@tanstack/query-core";

/**
 * A story's source over the REST machine endpoint of one scenario, through
 * TanStack Query's own client. The client, its cache and its retries are the
 * source's own, as an application's would be; failures are not retried, so a
 * story shows them at once. The client is never mounted: a story needs no
 * refetch on window focus or reconnect, and mounting would subscribe to the
 * window for the page's life.
 *
 * @note Impure: the source it returns sends requests.
 */
export default function createRestStorySource(
  scenario: ApiScenario,
): Source<Machine> {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return createRestMachineSource(
    scenario,
    (query) => new QueryObserver(client, query),
  );
}
