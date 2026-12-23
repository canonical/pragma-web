import type { QuerySourceConfig } from "../../../src/lib/source/index.js";
import answerFetches from "../../bindings/answerFetches.js";
import {
  type ApiScenario,
  answerExampleRequest,
} from "../../examples/machines/api/index.js";
import { createRestMachineSource } from "../../examples/machines/sources/index.js";
import type { Machine } from "../../examples/machines/types.js";
import type { ExampleEndpoint } from "./types.js";

type Observer = ReturnType<QuerySourceConfig<Machine>["createObserver"]>;
type Observation = ReturnType<Observer["getCurrentResult"]>;

/**
 * Create a source over the example API's REST endpoint, with the least a
 * query client does: it asks once for each observer, and keeps no cache.
 *
 * @note Impure: answers every `fetch` of the test from the example API, and
 * remembers the requests under way.
 */
export default function createExampleEndpoint(
  scenario: ApiScenario,
): ExampleEndpoint {
  answerFetches(answerExampleRequest);
  const underWay = new Set<Promise<void>>();
  return {
    source: createRestMachineSource(scenario, ({ queryFn }) => {
      const listeners = new Set<(observation: Observation) => void>();
      let observation: Observation = {
        status: "pending",
        data: undefined,
        error: null,
      };
      const publish = (next: Observation): void => {
        observation = next;
        for (const listener of listeners) listener(next);
      };
      const asked = queryFn().then(
        (data) => publish({ status: "success", data, error: null }),
        (error: unknown) =>
          publish({ status: "error", data: undefined, error }),
      );
      underWay.add(asked);
      asked.finally(() => underWay.delete(asked));
      return {
        getCurrentResult: () => observation,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        destroy: () => listeners.clear(),
      };
    }),
    answerAll: async () => {
      await Promise.all(underWay);
    },
  };
}
