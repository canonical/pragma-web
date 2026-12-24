import type { Source } from "@canonical/dataviews-core";
import {
  type ApiScenario,
  createGraphQLMachineSource,
  type Machine,
} from "@canonical/dataviews-core/testing";
import {
  createOperationDescriptor,
  Environment,
  Network,
  RecordSource,
  Store,
} from "relay-runtime";

/**
 * A story's source over the GraphQL machine endpoint of one scenario,
 * through a Relay environment of its own.
 *
 * @note Impure: the source it returns sends requests.
 */
export default function createGraphQLStorySource(
  scenario: ApiScenario,
): Source<Machine> {
  return createGraphQLMachineSource(scenario, {
    createEnvironment: (fetch) =>
      new Environment({
        network: Network.create(fetch),
        store: new Store(new RecordSource()),
      }),
    createOperation: createOperationDescriptor,
  });
}
