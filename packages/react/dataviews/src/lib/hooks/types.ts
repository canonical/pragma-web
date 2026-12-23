/** Hook domain types for the hooks every part shares. */

import type {
  Collection,
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  DataViewsStore,
  Facet,
  ReadonlyChannel,
  ResetConfig,
  RowRecord,
  SchemaFieldDefinition,
  SelectionGroup,
} from "@canonical/dataviews-core";
import type {
  BindingContext,
  FocusTarget,
  Machine,
  PageSelection,
  ResolvedLabels,
  RowScopes,
} from "@canonical/dataviews-core/bindings";
import type { FocusEvent, ReactNode, Ref, RefObject } from "react";
import type { AnnouncerHandle, AnnouncerTopic } from "../common/index.js";

/**
 * What `useDataViewsValue` takes over the whole snapshot: the channel, then
 * an optional `isEqual`.
 */
export type UseDataViewsValueWholeProps<T> = readonly [
  channel: ReadonlyChannel<T>,
  options?: {
    readonly select?: undefined;
    /** Whether the next snapshot says the same as the one held. */
    readonly isEqual?: (previous: T, next: T) => boolean;
  },
];

/**
 * What `useDataViewsValue` takes through a selector: the channel, then
 * `select` and an optional `isEqual`.
 */
export type UseDataViewsValueSelectedProps<T, TSelected> = readonly [
  channel: ReadonlyChannel<T>,
  options: {
    /** Reads the part of the snapshot a render needs. */
    readonly select: (value: T) => TSelected;
    /** Whether the next value says the same as the one held. */
    readonly isEqual?: (previous: TSelected, next: TSelected) => boolean;
  },
];

/**
 * What `useDataViewsValue` takes: the channel, then optional `select` and
 * `isEqual`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type UseDataViewsValueProps<T, TSelected = T> =
  UseDataViewsValueWholeProps<T> | UseDataViewsValueSelectedProps<T, TSelected>;

/**
 * What `useDataViewsValue` returns: the channel's current value, or the part
 * `select` picks, held at one reference while `isEqual` says it is the same.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type UseDataViewsValueResult<T> = T;

/**
 * What `useSelectAllOnPage` takes: the store's selection, which it
 * edits, and the page's identities it acts on.
 */
export type UseSelectAllOnPageProps = readonly [
  selection: SelectionGroup,
  ids: readonly string[],
];

/** What `useSelectAllOnPage` returns: how much of the page is selected, and its toggle. */
export type UseSelectAllOnPageResult = PageSelection;

/** What `useHydrationFocusHandoff` takes: whether scripts have taken over. */
export type UseHydrationFocusHandoffProps = readonly [hydrated: boolean];

/**
 * What `useHydrationFocusHandoff` returns: the ref for the link a server
 * renders, and the ref for the button that replaces it once hydrated.
 */
export type UseHydrationFocusHandoffResult = {
  /** The link a server renders, attached only before hydration. */
  readonly link: RefObject<HTMLAnchorElement | null>;
  /** The button that replaces the link once hydrated, and takes its focus. */
  readonly button: RefObject<HTMLButtonElement | null>;
};

/** What `useFocusRescue` takes: the control stranded focus goes to. */
export type UseFocusRescueProps = readonly [
  fallback: RefObject<HTMLElement | null>,
];

/**
 * What `useFocusRescue` returns: the handlers to spread on the group whose
 * controls it watches.
 */
export type UseFocusRescueResult = {
  /** Records the control that took the focus. */
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
  /** Forgets it once the focus leaves. */
  readonly onBlur: () => void;
};

/**
 * What `useMergedRef` takes: the part's own attach, which may answer its
 * cleanup, then the caller's ref, if any.
 */
export type UseMergedRefProps<TElement> = readonly [
  attach: (node: TElement) => (() => void) | undefined,
  options?: {
    /** The caller's ref, merged beside the part's own attach. */
    readonly ref?: Ref<TElement> | undefined;
  },
];

/**
 * What `useMergedRef` returns: one callback ref, answering the cleanup that
 * detaches the part and the caller.
 */
export type UseMergedRefResult<TElement> = (node: TElement) => () => void;

/**
 * What `useIsHydrated` returns: whether scripts have taken over the page —
 * false on the server and while hydrating, true after.
 */
export type UseIsHydratedResult = boolean;

/** What the answered-facets hook takes: the provider whose result answers. */
export type UseAnsweredFacetsProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = readonly [provider: DataViewsProvider<TFields, TRow>];

/** The facets answering the applied filter and search, by field, or null. */
export type UseAnsweredFacetsResult = Readonly<Record<string, Facet>> | null;

/** What the facets hook takes: the provider whose result carries the facets. */
export type UseFacetsProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = UseAnsweredFacetsProps<TFields, TRow>;

/** What the facets hook returns, each keyed by field. */
export type UseFacetsResult = {
  /**
   * The facets of the result answering the applied filter and search, or
   * null while no result answers it: what counts and ranges are read from.
   */
  readonly answered: UseAnsweredFacetsResult;
  /**
   * The facets the latest result answered, whichever query it answered, or
   * null before any: what the server's options are listed from, so they stay
   * until a newer result lands.
   */
  readonly latest: Readonly<Record<string, Facet>> | null;
};

/** What `useLabels` takes: the collection, then the application's labels. */
export type UseLabelsProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = readonly [
  collection: Collection<TFields, TRow>,
  options?: {
    /** The application's labels, over what the collection declares. */
    readonly labels?: DataViewsLabels<TFields> | undefined;
  },
];

/** What `useLabels` returns: the names every part gives the data. */
export type UseLabelsResult = ResolvedLabels;

/** What `useMessages` takes: the application's messages, if any. */
export type UseMessagesProps = readonly [
  options?: {
    /** The application's messages, over the English record. */
    readonly messages?: Partial<DataViewsMessages> | undefined;
  },
];

/**
 * What `useMessages` returns: every message a root speaks, the application's
 * over the English record.
 */
export type UseMessagesResult = DataViewsMessages;

/**
 * What `useRowScopes` takes: the provider whose rows are scoped, and the
 * names of the fields each scope observes, held at one reference.
 */
export type UseRowScopesProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> = readonly [
  provider: DataViewsProvider<TFields, TRow>,
  fields: readonly string[],
];

/** The row-scope registry `useRowScopes` mints for one renderer. */
export type UseRowScopesResult<TRow extends object = RowRecord> =
  RowScopes<TRow>;

/** What a part hands a machine of its root: the provider, and its words. */
export type MachineScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> = Pick<
  BindingContext<TFields, TRow, ReactNode>,
  "provider" | "messages" | "names"
> & {
  /** Says an outcome through the root's announcer. */
  readonly announce: (message: ReactNode, topic?: AnnouncerTopic) => void;
};

/**
 * What `useMachine` takes: the core's function that creates the machine, the
 * provider and words of the root, and the machine's config, held at one
 * reference while it says the same.
 */
export type UseMachineProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TConfig extends object,
  TMachine extends Pick<
    Machine<unknown, TConfig, ReactNode>,
    "observe" | "update"
  >,
> = readonly [
  create: (
    context: BindingContext<TFields, TRow, ReactNode>,
    config: TConfig,
  ) => TMachine,
  scope: MachineScope<TFields, TRow>,
  config: TConfig,
];

/** What `useMachine` returns: one machine for as long as its provider is. */
export type UseMachineResult<TMachine> = TMachine;

/**
 * What `useFocusRequest` takes: the part's element, and the machine that asks
 * for focus. The ids the machine gives its controls stand in `data-control`,
 * on the control, on the part, or on what holds the control.
 */
export type UseFocusRequestProps = readonly [
  part: RefObject<HTMLElement | null>,
  machine: {
    readonly state: ReadonlyChannel<{ readonly focus: FocusTarget | null }>;
    /** Called once a request was handled, whether or not focus moved. */
    readonly focused: () => void;
  },
  options?: {
    /** Leave focus on any control that still has it, in the part or not. */
    readonly onlyIfLost?: boolean | undefined;
  },
];

/** What `useFocusRequest` returns: nothing, since it only moves focus. */
export type UseFocusRequestResult = undefined;

/**
 * What `useFocusReport` takes: the part's element, and the machine to tell
 * where focus is.
 */
export type UseFocusReportProps = readonly [
  part: RefObject<HTMLElement | null>,
  machine: {
    /** Focus is on the control of this id, as `data-control` carries it. */
    readonly arrive: (controlId: string) => void;
    /** Focus left the part. */
    readonly leave: () => void;
  },
];

/** What `useFocusReport` returns: the handlers to spread on the part. */
export type UseFocusReportResult = {
  readonly onFocus: () => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
  /** A press holds what is reported until it ends. */
  readonly onPointerDownCapture: () => void;
};

/** What `useStableCallback` takes: the caller's function, rebuilt or not. */
export type UseStableCallbackProps<
  TArgs extends readonly unknown[],
  TResult,
> = readonly [callback: (...args: TArgs) => TResult];

/** What `useStableCallback` answers: the caller's function behind one identity. */
export type UseStableCallbackResult<
  TArgs extends readonly unknown[],
  TResult,
> = (...args: TArgs) => TResult;

/** What `useAnnouncer` returns: a root's announcer, as the root renders and speaks through it. */
export type UseAnnouncerResult = {
  /** The ref the root renders its announcer's region with. */
  readonly ref: RefObject<AnnouncerHandle | null>;
  /**
   * Say an outcome that has no place on screen, through the region, under a
   * topic where the outcome has one latest answer; one identity for as long
   * as the root is mounted.
   */
  readonly announce: (message: ReactNode, topic?: AnnouncerTopic) => void;
};

/**
 * What `useStableValue` takes: the value rebuilt every render, and whether
 * it says the same as the one held.
 */
export type UseStableValueProps<TValue> = readonly [
  value: TValue,
  equals: (held: TValue, next: TValue) => boolean,
];

/** What `useStableValue` answers: the value held at one reference while it says the same. */
export type UseStableValueResult<TValue> = TValue;

/** What the redraw hook takes: the provider whose destinations a render spells. */
export type UseRedrawOnDestinationInputsProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = readonly [provider: DataViewsProvider<TFields, TRow>];

/** What the redraw hook returns: nothing, since it only redraws. */
export type UseRedrawOnDestinationInputsResult = undefined;

/**
 * What `useReset` takes: the store, then the reset's config; a bare reset
 * when left out.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type UseResetProps<TRow extends object = RowRecord> = readonly [
  store: DataViewsStore<TRow>,
  options?: ResetConfig,
];

/**
 * What `useReset` returns: whether the reset would change anything, the
 * reset, and where it leads without scripts.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type UseResetResult = {
  /** Whether a reset would change anything; a boolean, so React compares it by value. */
  readonly resettable: boolean;
  /** The reset; one identity while the config is spelled the same. */
  readonly reset: () => boolean;
  /**
   * Where the reset lands as the adapter's href; null without `spellHref`,
   * a query path, or a runnable `to`.
   */
  readonly href: string | null;
};
