import type {
  DataViewsMessages,
  DataViewsProvider,
  DataViewsProviderConfig,
  NavigationAdapter,
  Persistor,
  Source,
  ViewStore,
} from "@canonical/dataviews-core";
import type {
  Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";

/** The machine collection's field definitions, for typing a provider over it. */
export type MachineFields = typeof machineCollection.schema.fields;

/** The provider every story drives, over the machine collection. */
export type MachineProvider = DataViewsProvider<MachineFields, Machine>;

/** How one story's collection is set up. Read once, when the story mounts. */
export type StoryProviderConfig = {
  /** The source the parts read; every machine by default. */
  readonly source?: (() => Source<Machine>) | undefined;
  /**
   * The query the provider starts on, as the canonical text an initial state
   * carries; nothing filtered or ordered, on the first page, otherwise.
   */
  readonly query?: string | undefined;
  /** Commands issued once the provider is built: a sort, a selection. */
  readonly prepare?: ((provider: MachineProvider) => void) | undefined;
  /** Where the applied query lives; in the provider alone by default. */
  readonly navigation?: NavigationAdapter | undefined;
  /** Where the collection's saved views live; none by default. */
  readonly views?: ViewStore | undefined;
  /** Where the reader's arrangement lives; in memory by default. */
  readonly persistor?: Persistor | undefined;
  /** The fields whose facets every request asks for; none by default. */
  readonly facets?: DataViewsProviderConfig<MachineFields, Machine>["facets"];
};

/** The arg every story takes beside its part's: the words its roots speak. */
export type StoryWords = {
  /** Messages over the English record; none by default. */
  readonly messages?: Partial<DataViewsMessages> | undefined;
};
