/**
 * The application surface of the core, spelled name by name.
 *
 * Every public name is listed here explicitly and nothing is re-exported
 * domain by domain: a domain barrel is the route sibling domains take to
 * one another and may carry names that never leave the package, so a name
 * joins this list only by its own line. Framework bindings take the shared
 * machinery from `./bindings`, and an application that keeps saved views
 * or mounts a virtualized table imports the bytes from `./indexeddb` and
 * `./virtualization`.
 */

export type { ActionRequest, ActionRun } from "./action/index.js";
export { createActionRunner } from "./action/index.js";
export type { Collection, CollectionConfig } from "./collection/index.js";
export { createCollection } from "./collection/index.js";
export type { DisplayStatus } from "./display/index.js";
export type { FilterHandle, TextFilterOperator } from "./filter/index.js";
export type { DataViewsLabels } from "./labels/index.js";
export type { DataViewsMessages, RecordNoun } from "./messages/index.js";
export type {
  MemoryNavigation,
  MemoryNavigationConfig,
  NavigationAdapter,
  RequestNavigationConfig,
  WindowNavigationConfig,
} from "./navigation/index.js";
export {
  createMemoryNavigation,
  createRequestNavigation,
  createWindowNavigation,
} from "./navigation/index.js";
export type { ReadonlyChannel } from "./observable/index.js";
export type { Persistor, PreferencesState } from "./presentation/index.js";
export type {
  AnyDataViewsProvider,
  DataViewsProvider,
  DataViewsProviderConfig,
} from "./provider/index.js";
export { createDataViewsProvider } from "./provider/index.js";
export type {
  Predicate,
  PredicateOperand,
  PredicateOperator,
  Query,
  ResultWindow,
  Slice,
  SortDirection,
  SortTerm,
} from "./query/index.js";
export { DEFAULT_WINDOW, EMPTY_SLICE, spellQueryKey } from "./query/index.js";
export type {
  Count,
  Facet,
  SourceDelivery,
  SourcePage,
  SourceRefusal,
} from "./result/index.js";
export type { Applicability, RowRecord } from "./rows/index.js";
export type {
  FieldKindOperators,
  FieldNameOf,
  SchemaFieldDefinition,
} from "./schema/index.js";
export type {
  ArraySource,
  ArraySourceConfig,
  CapabilityDeclaration,
  LoadedAnswer,
  LoadedSource,
  LoadedSourceConfig,
  PageConfig,
  QuerySourceConfig,
  RelaySourceConfig,
  SliceReading,
  Source,
  SourceCapabilities,
  SourceRequest,
} from "./source/index.js";
export {
  createArraySource,
  createLoadedSource,
  createPage,
  createQuerySource,
  createRelaySource,
  declareCapabilities,
  readSlice,
} from "./source/index.js";
export type {
  DataViewsStore,
  InitialState,
  PreferencesGroup,
  QueryGroup,
  QueryState,
  ResetConfig,
  ResultGroup,
  ResultGroupState,
  SelectionGroup,
} from "./store/index.js";
export type {
  SavedView,
  SavedViews,
  SavedViewsPort,
  ViewCommand,
  ViewDraft,
  ViewStore,
} from "./views/index.js";
export { createSavedViews } from "./views/index.js";
export type {
  DecodedQuery,
  DecodeQueryConfig,
  EncodeQueryConfig,
} from "./wire/index.js";
export { decodeQuery, encodeQuery } from "./wire/index.js";
