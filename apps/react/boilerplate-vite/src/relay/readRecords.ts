import type { Environment } from "relay-runtime";
import type { StoreRecords } from "./types.js";

/**
 * The records in an environment's store as plain JSON, for the server to
 * embed in the page; the browser passes them to `createEnvironment`.
 */
export default function readRecords(environment: Environment): StoreRecords {
  return environment.getStore().getSource().toJSON() as StoreRecords;
}
