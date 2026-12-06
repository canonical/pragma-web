import { Environment, RecordSource, Store } from "relay-runtime";
import {
  type CreateReplayCollectorOptions,
  createReplayCollector,
} from "relay-runtime-network";
import createNetwork from "./createNetwork.js";
import type { ReplayRecords } from "./types.js";

/**
 * Whether a response is worth replaying: a successful one that carries data
 * and no `errors`. A failed status, or an answer with `errors` (with data or
 * without), is left out, so its error text never reaches the page and the
 * browser asks the network itself; the server rendered its loading state for
 * it, which the browser's first render also shows while it fetches, so the
 * two still match.
 */
const isReplayable: NonNullable<
  CreateReplayCollectorOptions["shouldCapture"]
> = (_context, output) => {
  const { data, errors } = output.payload as {
    readonly data?: unknown;
    readonly errors?: unknown;
  };

  return (
    (output.status === null || output.status < 400) &&
    data !== undefined &&
    data !== null &&
    (errors === undefined ||
      errors === null ||
      (Array.isArray(errors) && errors.length === 0))
  );
};

/**
 * The Relay environment of one server request, with the library's replay
 * collector capturing each successful response it receives. `readRecords`
 * returns them, which is all that crosses to the browser: only what the
 * page's operations fetched, never the whole store.
 */
export default function createServerEnvironment({
  graphqlUrl,
}: {
  readonly graphqlUrl?: string;
}): { readonly environment: Environment; readRecords(): ReplayRecords } {
  const collector = createReplayCollector({ shouldCapture: isReplayable });

  return {
    environment: new Environment({
      network: createNetwork({ graphqlUrl, middleware: collector.middleware }),
      store: new Store(new RecordSource()),
    }),
    readRecords: () => collector.getRecords(),
  };
}
