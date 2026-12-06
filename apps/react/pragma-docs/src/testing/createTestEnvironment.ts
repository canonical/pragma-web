import {
  Environment,
  type FetchFunction,
  Network,
  RecordSource,
  Store,
} from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import getDataID from "../relay/getDataID.js";

/**
 * An environment for tests and stories: its store starts from `records`,
 * and every operation goes to `fetchFn`, or fails without one, so nothing
 * reaches a graph server. A page renders from the seeded store as it does
 * from the records its route's `warm` fetched on the server.
 */
export default function createTestEnvironment({
  records,
  fetchFn = () => Promise.reject(new Error("this environment has no network")),
}: {
  readonly records?: RecordMap;
  readonly fetchFn?: FetchFunction;
} = {}): Environment {
  return new Environment({
    getDataID,
    network: Network.create(fetchFn),
    store: new Store(RecordSource.create(records)),
  });
}
