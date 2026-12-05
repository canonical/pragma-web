import type { Environment } from "relay-runtime";
import type { StoreRecords } from "./StoreRecords.js";

/**
 * Take the records in an environment's store, to embed them in the page.
 *
 * On the server, after the route's `warm` has fetched, this is everything the
 * page renders from; the browser passes it to `createEnvironment` as
 * `records`.
 *
 * @param environment - The request's environment.
 * @returns The store's records as plain JSON.
 *
 * @example
 * ```ts
 * const initialData = { relay: { records: readRecords(environment) } };
 * ```
 */
export function readRecords(environment: Environment): StoreRecords {
  return environment.getStore().getSource().toJSON() as StoreRecords;
}
