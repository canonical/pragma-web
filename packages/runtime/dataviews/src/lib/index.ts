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

export type {
  ActionFailure,
  ActionOutcome,
  ActionRequest,
  ActionRun,
} from "./action/index.js";
export { createActionRunner } from "./action/index.js";
export type {
  Collection,
  CollectionConfig,
  RecordTypes,
} from "./collection/index.js";
export { createCollection } from "./collection/index.js";
export type {
  ResultState,
  ResultStatus,
} from "./coordinator/index.js";
export type { DisplayStatus } from "./display/index.js";
export type {
  FilterFeedback,
  FilterHandle,
  FilterHandles,
  FilterInputState,
  FurtherConjunct,
} from "./filter/index.js";
export type { DataViewsLabels } from "./labels/index.js";
export type {
  DataViewsMessages,
  FacetCountWords,
  RecordNoun,
} from "./messages/index.js";
export type {
  HistoryMode,
  MemoryNavigation,
  MemoryNavigationConfig,
  NavigateOptions,
  NavigationAdapter,
  PlatformLocation,
  RequestNavigationConfig,
  WindowNavigationConfig,
} from "./navigation/index.js";
export {
  createMemoryNavigation,
  createRequestNavigation,
  createWindowNavigation,
} from "./navigation/index.js";
export type { ReadonlyChannel } from "./observable/index.js";
export type {
  JsonValue,
  Persistor,
  PreferenceKey,
  PreferencePatch,
  PreferenceResult,
  PreferenceScope,
  PreferencesState,
  PresentationTarget,
  ViewPresentation,
} from "./presentation/index.js";
export type {
  DataViewsProvider,
  DataViewsProviderConfig,
  HistoryPolicy,
  QueryTransition,
} from "./provider/index.js";
export { createDataViewsProvider } from "./provider/index.js";
export type {
  GroupPath,
  GroupTerm,
  Predicate,
  PredicateCondition,
  PredicateEdit,
  PredicateOperand,
  PredicateOperator,
  PredicateRef,
  Query,
  QueryClearPath,
  ResultWindow,
  Slice,
  SortDirection,
  SortTerm,
  WindowNavigation,
} from "./query/index.js";
export {
  DEFAULT_WINDOW,
  EMPTY_SLICE,
  readCondition,
} from "./query/index.js";
export type {
  Completion,
  Count,
  Facet,
  FacetValue,
  GroupSummary,
  PageCursors,
  QueryIssue,
  QueryIssueCode,
  ResultProblem,
  ResultProvenance,
  SourceCounts,
  SourceDelivery,
  SourceFailure,
  SourcePage,
  SourceRefusal,
  SourceRefusalCode,
  SourceRefusalPart,
} from "./result/index.js";
export type {
  Applicability,
  RowEntry,
  RowIdentifier,
  RowModel,
  RowRecord,
} from "./rows/index.js";
export type {
  AppliedOf,
  ChoicesField,
  DateField,
  EmptyOr,
  FieldKind,
  FieldKindOperators,
  FieldNameOf,
  FieldValidation,
  NumberField,
  NumberUnits,
  PresenceField,
  Schema,
  SchemaFieldDefinition,
  SchemaPredicateResult,
  TextField,
} from "./schema/index.js";
export { createSchema } from "./schema/index.js";
export type { SelectionState } from "./selection/index.js";
export type {
  ActionCapabilities,
  ActionTargets,
  ArraySource,
  ArraySourceConfig,
  CapabilityDeclaration,
  CountCapabilities,
  CountSupport,
  EmptyPlacement,
  GroupCapabilities,
  PageConfig,
  PaginationCapabilities,
  QuerySourceConfig,
  RelaySourceConfig,
  SliceReading,
  SortCapabilities,
  SortTiebreak,
  Source,
  SourceActionRequest,
  SourceActionRunner,
  SourceCapabilities,
  SourceRequest,
} from "./source/index.js";
export {
  createArraySource,
  createPage,
  createQuerySource,
  createRelaySource,
  declareCapabilities,
  readSlice,
} from "./source/index.js";
export type {
  AnswerGroup,
  AnswerState,
  DataViewsStore,
  InitialState,
  PreferencePath,
  PreferencesGroup,
  QueryDestination,
  QueryGroup,
  QueryState,
  ResetConfig,
  ResetPath,
  ResetRefusal,
  VisitGroup,
  VisitState,
} from "./store/index.js";
export type {
  SavedView,
  SavedViews,
  SavedViewsPort,
  UnreadableView,
  ViewChanges,
  ViewCommand,
  ViewCommandState,
  ViewCreateResult,
  ViewDraft,
  ViewGetResult,
  ViewList,
  ViewOutcome,
  ViewRemoveResult,
  ViewRevision,
  ViewSettledOutcome,
  ViewStore,
  ViewsState,
  ViewUpdateResult,
} from "./views/index.js";
export { createSavedViews } from "./views/index.js";
export type {
  DecodedQuery,
  DecodeQueryConfig,
  EncodeQueryConfig,
} from "./wire/index.js";
export { decodeQuery, encodeQuery } from "./wire/index.js";
