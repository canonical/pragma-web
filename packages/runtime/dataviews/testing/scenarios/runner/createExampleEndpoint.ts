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
 * query client does: it asks once for each observer subscribed to, and keeps
 * no cache.
 *
 * @note Impure: answers every `fetch` of the test from the example API, and
 * remembers the requests under way.
 */
export default function createExampleEndpoint(
  scenario: ApiScenario,
): ExampleEndpoint {
  answerFetches(answerExampleRequest);
  const underWay = new Set<Promise<Observation>>();
  return {
    source: createRestMachineSource(scenario, ({ queryFn }) => {
      const listeners = new Set<(observation: Observation) => void>();
      let observation: Observation = {
        status: "pending",
        data: undefined,
        error: null,
      };
      const publish = (next: Observation): Observation => {
        observation = next;
        for (const listener of listeners) listener(next);
        return next;
      };
      let asked: Promise<Observation> | null = null;
      const ask = (): Promise<Observation> => {
        if (asked === null) {
          const asking = queryFn().then(
            (data) => publish({ status: "success", data, error: null }),
            (error: unknown) =>
              publish({ status: "error", data: undefined, error }),
          );
          underWay.add(asking);
          asking.finally(() => underWay.delete(asking));
          asked = asking;
        }
        return asked;
      };
      return {
        getCurrentResult: () => observation,
        subscribe: (listener) => {
          listeners.add(listener);
          void ask();
          return () => {
            listeners.delete(listener);
          };
        },
        refetch: ask,
        destroy: () => listeners.clear(),
      };
    }),
    answerAll: async () => {
      await Promise.all(underWay);
    },
  };
}
