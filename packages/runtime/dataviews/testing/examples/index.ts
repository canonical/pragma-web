/** The example records, their sources and their API, and the example locales. */

export { default as ar } from "./locales/ar.js";
export { default as fr } from "./locales/fr.js";
export type {
  ApiScenario,
  BarMachine,
  Machine,
  RelayClient,
  SortableField,
} from "./machines/index.js";
export {
  answerBehind,
  answerExampleRequest,
  barMachineCollection,
  barMachines,
  buildMachines,
  createAddressedNavigation,
  createEmptySource,
  createFailingSource,
  createForbiddingSource,
  createGraphQLMachineSource,
  createMachineSource,
  createOneTermSource,
  createPendingSource,
  createRestMachineSource,
  createSourceWithoutCores,
  createUncountedSource,
  machineCollection,
  pooledMachineCollection,
  pooledMachines,
  readHostName,
  spareMachineCollection,
  spareMachines,
  storyMachines,
} from "./machines/index.js";
export type { Workload } from "./workloads/index.js";
export { storyWorkloads, workloadCollection } from "./workloads/index.js";
