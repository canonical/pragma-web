/** The shapes the bindings' test builders take and answer with. */

import type { Mock } from "vitest";
import type {
  Collection,
  DataViewsProvider,
  DataViewsProviderConfig,
  FieldKindOperators,
  NavigationAdapter,
  Persistor,
  Source,
  SourceCapabilities,
  SourceDelivery,
  ViewStore,
} from "../../src/lib/index.js";
import type { Machine } from "../examples/index.js";
import type { ManualSource, ManualSourceConfig } from "../types.js";
import type { machines } from "./machines.js";

/** One record the operator cases look through. */
export type OperatorRecord = {
  readonly id: string;
  /** Deliberately wider than text: the cases include values that are not. */
  readonly name?: unknown;
  /** Deliberately wider than a status, for the same reason. */
  readonly status?: unknown;
};

/**
 * One operator with its operands and the records it holds, in record order.
 * A text operator looks at `name`, a choice operator at `status`.
 */
export type OperatorCase = {
  readonly operator: FieldKindOperators["text" | "choices"];
  readonly operands: readonly string[];
  readonly matches: readonly string[];
  /** What the case pins, for a failure to say. */
  readonly pins: string;
};

/** One record the facet cases compute over. */
export type FacetRecord = {
  readonly id: string;
  readonly name: string;
  /** Deliberately wider than a status: the cases include values that are not. */
  readonly status?: unknown;
  /** Deliberately wider than a number, for the same reason. */
  readonly cores?: unknown;
};

/**
 * One query and the facets it answers: each status with how many matching
 * records hold it, and the least and greatest cores.
 */
export type FacetCase = {
  readonly query: {
    readonly isAny?: readonly string[];
    readonly isNone?: readonly string[];
    readonly gte?: number;
    readonly lte?: number;
    readonly search?: string;
  };
  readonly status: readonly (readonly [string | number, number])[];
  readonly cores: readonly [number | null, number | null];
  /** What the case pins, for a failure to say. */
  readonly pins: string;
};

/** One answer from the mock machine API: its HTTP status and its parsed body. */
export type MockApiAnswer = {
  readonly status: number;
  readonly body: unknown;
};

/**
 * The fields of the machine collection, for typed handles and providers.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MachineFields = typeof machines.schema.fields;

/**
 * How one test's machine provider is set up.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MachineProviderConfig = Omit<
  ManualSourceConfig<Machine>,
  "capabilities"
> & {
  readonly capabilities?: SourceCapabilities | undefined;
  /** The rows every request is answered with at once; by hand when left out. */
  readonly rows?: readonly Machine[] | undefined;
  readonly navigation?: NavigationAdapter | undefined;
  readonly views?: ViewStore | undefined;
  readonly persistor?: Persistor | undefined;
  readonly initialState?: DataViewsProviderConfig<
    MachineFields,
    Machine
  >["initialState"];
};

/**
 * The provider every test drives, over the machine collection.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MachineProvider = DataViewsProvider<MachineFields, Machine>;

/**
 * A machine provider over a manual source, with the source to answer it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MachineFixture = {
  readonly provider: MachineProvider;
  readonly collection: Collection<MachineFields, Machine>;
  readonly source: ManualSource<Machine>;
};

/**
 * What the stand-in hands a test: a way to resize, and to remove it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ResizeObserverStandIn = {
  /** Report an element's new size to its observers; block size 0 by default. */
  readonly resize: (
    element: Element,
    inlineSize: number,
    blockSize?: number,
  ) => void;
  /** How many observers observe an element. */
  readonly observing: (element: Element) => number;
  /** Remove the stand-in and restore the observer it replaced. */
  readonly uninstall: () => void;
};

/** A source that hands each delivery on cue, counting its stops. */
export type CuedSource = {
  readonly source: Source<Machine>;
  /** Hand `delivery` to every request executed so far. */
  readonly send: (delivery: SourceDelivery<Machine>) => void;
  readonly stop: Mock<() => void>;
};
