/**
 * What another package's tests and stories read, from `./testing`: the test
 * doubles, the example records, the file-rule readers, and the provider's
 * host, by which a test moves a provider as its ports do. The core's own
 * tests read the barrel above, which holds the rest.
 */

export { readProviderHost } from "../../src/lib/provider/index.js";
export type {
  MachineFields,
  MachineFixture,
  MachineProvider,
  MachineProviderConfig,
  ResizeObserverStandIn,
} from "../bindings/index.js";
export {
  buildMachine,
  createMachineProvider,
  createTokenMessages,
  fakeAnnouncerClock,
  findEnglish,
  installPopoverStandIn,
  installResizeObserverStandIn,
  machines,
  standInDialogs,
  subscribeToBusy,
} from "../bindings/index.js";
export { default as buildPage } from "../buildPage.js";
export { default as buildStoredView } from "../buildStoredView.js";
export { default as createDeferred } from "../createDeferred.js";
export { default as createManualSource } from "../createManualSource.js";
export { default as createRecordingNavigation } from "../createRecordingNavigation.js";
export { default as createStandInPersistor } from "../createStandInPersistor.js";
export { default as createStandInViewStore } from "../createStandInViewStore.js";
export type {
  ApiScenario,
  BarMachine,
  Machine,
  SortableField,
  Workload,
} from "../examples/index.js";
export {
  answerBehind,
  answerExampleRequest,
  ar,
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
  fr,
  machineCollection,
  pooledMachineCollection,
  pooledMachines,
  readHostName,
  spareMachineCollection,
  spareMachines,
  storyMachines,
  storyWorkloads,
  workloadCollection,
} from "../examples/index.js";
export { default as installFakeClock } from "../installFakeClock.js";
export { default as listFileRuleFindings } from "../listFileRuleFindings.js";
export { default as listUnmarkedNames } from "../listUnmarkedNames.js";
export { default as readDisplayStatus } from "../readDisplayStatus.js";
export { default as runFailureHandlers } from "../runFailureHandlers.js";
export type {
  DrivenPage,
  Scenario,
  ScenarioDriver,
} from "../scenarios/index.js";
export {
  attachMarkup,
  createPageDriver,
  installLayoutStandIn,
  listScenarios,
} from "../scenarios/index.js";
export type { Deferred, ManualSource, ManualSourceConfig } from "../types.js";
export { default as waitForState } from "../waitForState.js";
