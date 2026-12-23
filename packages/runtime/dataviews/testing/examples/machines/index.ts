/** The example machines: the records, their collections and the sources over them. */

export type { ApiScenario } from "./api/index.js";
export { answerBehind, answerExampleRequest } from "./api/index.js";
export { default as buildMachines } from "./buildMachines.js";
export { default as createAddressedNavigation } from "./createAddressedNavigation.js";
export { default as createEmptySource } from "./createEmptySource.js";
export { default as createFailingSource } from "./createFailingSource.js";
export { default as createForbiddingSource } from "./createForbiddingSource.js";
export { default as createMachineSource } from "./createMachineSource.js";
export { default as createOneTermSource } from "./createOneTermSource.js";
export { default as createPendingSource } from "./createPendingSource.js";
export { default as createSourceWithoutCores } from "./createSourceWithoutCores.js";
export { default as createUncountedSource } from "./createUncountedSource.js";
export {
  barMachineCollection,
  barMachines,
  machineCollection,
  pooledMachineCollection,
  pooledMachines,
  spareMachineCollection,
  spareMachines,
  storyMachines,
} from "./fixtures.js";
export { default as readHostName } from "./readHostName.js";
export type { RelayClient } from "./sources/index.js";
export {
  createGraphQLMachineSource,
  createRestMachineSource,
} from "./sources/index.js";
export type {
  BarMachine,
  Machine,
  MachineSourceConfig,
  PooledMachine,
  SortableField,
  SpareMachine,
} from "./types.js";
