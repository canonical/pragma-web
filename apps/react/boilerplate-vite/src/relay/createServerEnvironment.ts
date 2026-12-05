import { Environment, RecordSource, Store } from "relay-runtime";
import { createReplayCollector } from "relay-runtime-network";
import createNetwork from "./createNetwork.js";
import type { ReplayRecords } from "./types.js";

/**
 * The Relay environment of one server request, with the library's replay
 * collector capturing every response it receives. `readRecords` returns
 * those responses, which is all that crosses to the browser: only what the
 * page's operations fetched, never the whole store.
 */
export default function createServerEnvironment({
  graphqlUrl,
}: {
  readonly graphqlUrl?: string;
}): { readonly environment: Environment; readRecords(): ReplayRecords } {
  const collector = createReplayCollector();

  return {
    environment: new Environment({
      network: createNetwork({ graphqlUrl, middleware: collector.middleware }),
      store: new Store(new RecordSource()),
    }),
    readRecords: () => collector.getRecords(),
  };
}
