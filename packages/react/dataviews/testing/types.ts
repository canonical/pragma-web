import type {
  Collection,
  DataViewsProvider,
  DataViewsProviderConfig,
  FieldKindOperators,
  NavigationAdapter,
  Persistor,
  ReadonlyChannel,
  SavedView,
  Source,
  SourceCapabilities,
  SourceDelivery,
  ViewStore,
} from "@canonical/dataviews-core";
import type {
  ManualSource,
  ManualSourceConfig,
} from "@canonical/dataviews-core/testing";
import type { RenderHookResult } from "@testing-library/react";
import type { Mock } from "vitest";
import type { BoundFilterProps } from "../src/lib/pattern/DataViews/common/controls/DataViewsFilters/common/BoundFilter/types.js";
import type { PresenceFilterProps } from "../src/lib/pattern/DataViews/common/controls/DataViewsFilters/common/PresenceFilter/types.js";
import type { TextFilterProps } from "../src/lib/pattern/DataViews/common/controls/DataViewsFilters/common/TextFilter/types.js";
import type { HeaderCellProps } from "../src/lib/pattern/DataViews/common/renderers/DataTable/common/HeaderCell/types.js";
import type { Machine } from "../src/storybook/machines/index.js";
import type { machines } from "./machines.js";

import type { MachineFields, MachineFixture } from "./shared/types.js";

export type { FacetValue } from "../src/storybook/machines/api/index.js";
/** One machine record, the shape the stories and the tests share. */
export type { Machine } from "../src/storybook/machines/index.js";
/** The workload records the stories and the tests share. */
export type {
  Container,
  VirtualMachine,
  Workload,
} from "../src/storybook/workloads/index.js";
/** The shapes every binding's tests share. */
export type {
  CuedSource,
  FacetCase,
  FacetRecord,
  MachineFields,
  MachineFixture,
  MachineProvider,
  MachineProviderConfig,
  MockApiAnswer,
  OperatorCase,
  OperatorRecord,
  ResizeObserverStandIn,
} from "./shared/types.js";

/** A channel a test publishes on: the read side plus `set`. */
export type FakeChannel<T> = ReadonlyChannel<T> & {
  readonly set: (next: T) => void;
};

/** A view store kept in memory, with the ways another tab would change it. */
export type MemoryViewStore = {
  readonly store: ViewStore;
  /** Change a record as another tab would, and tell this one. */
  readonly elsewhere: (id: string, changes: Partial<SavedView>) => void;
  /** Delete a record as another tab would, and tell this one. */
  readonly drop: (id: string) => void;
};

/** What a mock server has done with the one request a test follows. */
export type MockRequestWatch = {
  /** Settles once the server has received the request. */
  readonly received: Promise<void>;
  /** Whether the server has finished with it, answering it or not. */
  readonly hasEnded: () => boolean;
  /** Stop following the server's events. */
  readonly stop: () => void;
};

/** The name of one machine field: what a machine sort term names. */
export type MachineFieldName = MachineFields[number]["field"];

/** How a faceted fleet provider is set up. */
export type FacetedFleetConfig = {
  /** How many machines the fleet holds; twelve by default. */
  readonly count?: number | undefined;
  /** The URL the provider stands on; none by default. */
  readonly href?: string | undefined;
  /** The query it starts on, as an initial state carries it; none by default. */
  readonly query?: string | undefined;
  /** The fields it asks facets for; the status and the cores by default. */
  readonly facets?: readonly ("status" | "cores")[] | undefined;
};

/** What the value hook's suites read from a channel: two lists and a page. */
export type Listing = {
  readonly ids: readonly number[];
  readonly other: readonly number[];
  readonly page: number;
};

/** A hook rendered inside a DataViews root, with the fixture it reads. */
export type RootedHook<TResult> = MachineFixture & {
  readonly hook: RenderHookResult<TResult, unknown>;
  /** How many times the hook has rendered so far. */
  readonly readRenders: () => number;
};

/** A record a case needs no field of but its identity. */
export type IdentifiedRecord = { readonly id: string };

/** What a bound filter case sets; the handle, label and definition follow the field. */
export type BoundFilterHarnessProps = Partial<
  Omit<BoundFilterProps, "handle" | "label" | "definition">
> & { readonly field?: "cpu" | "updated" | "memory" };

/** What a presence filter case sets; the handle, label and field are the root's. */
export type PresenceFilterHarnessProps = Partial<
  Omit<PresenceFilterProps, "handle" | "label" | "field">
>;

/**
 * What a text filter case sets; the handles, label, field and host are the
 * harness's.
 */
export type TextFilterHarnessProps = Partial<
  Omit<TextFilterProps, "findHandle" | "label" | "field" | "host">
>;

/** A record with an identity and a name. */
export type NamedRecord = { readonly id: string; readonly name: string };

/** A record with an identity and a count of cores. */
export type CoredRecord = { readonly id: string; readonly cores: number };

/** A record with an identity, a status and a spare flag. */
export type SpareRecord = {
  readonly id: string;
  readonly status: string;
  readonly spare: boolean;
};

/** A record with an identity and a status. */
export type StatusRecord = { readonly id: string; readonly status: string };

/** A record with an identity, a status and a CPU count. */
export type CpuRecord = {
  readonly id: string;
  readonly status: string;
  readonly cpu: number;
};

/** A record whose tag may be of any shape. */
export type TaggedRecord = { readonly id: string; readonly tag: unknown };

/** What a header cell case sets; the rest is a plain, unsorted column. */
export type HeaderCellCaseProps = Partial<HeaderCellProps>;

/** What a bundle of one consumer module writes: its chunks and assets. */
export type BundleOutput = {
  readonly output: readonly (
    | {
        readonly type: "chunk";
        readonly moduleIds: readonly string[];
        readonly code: string;
      }
    | {
        readonly type: "asset";
        readonly fileName: string;
        readonly source: string | Uint8Array;
      }
  )[];
};

/** One rule of the sheet: the selectors it resolves to, and its declarations. */
export type ResolvedRule = {
  readonly selectors: readonly string[];
  readonly declarations: string;
};

/** A host measured by its memory. */
export type MemoryRecord = { readonly id: string; readonly memory: number };

/** A record of the values a cell renders by its own rules. */
export type OddRecord = {
  readonly id: string;
  readonly ready: boolean;
  readonly big: bigint;
  readonly shape: object;
};

/** A machine carrying the fields its facets are computed from. */
export type FacetedRecord = IdentifiedRecord & {
  readonly status: string;
  readonly cpu: number;
  readonly name: string;
};

/** A record that may be placed in a region. */
export type PlacedRecord = { readonly id: string; readonly region?: string };

/** A record placed in a region. */
export type RegionRecord = { readonly id: string; readonly region: string };

/** One host of the quick filters' collection. */
export type QuickHost = {
  readonly id: string;
  readonly name: string;
  readonly status: string;
  readonly pool: string;
  readonly tags: readonly string[];
  readonly zone: string;
  readonly memory: number;
  readonly seen: string;
  readonly owner?: string;
};

/** How one quick filters' provider starts. */
export type QuickFilterProviderConfig = {
  /** The query the provider starts on, as canonical text. */
  readonly query?: string | undefined;
  /** A location, which spells addresses for links. */
  readonly navigation?: NavigationAdapter | undefined;
  /** The fields the source counts beside `zone`, which it always counts. */
  readonly facets?:
    | readonly Exclude<keyof QuickHost, "id" | "name">[]
    | undefined;
};

/** A workload whose memory applies to virtual machines alone. */
export type TypedWorkload = {
  readonly id: string;
  readonly type: "container" | "virtual-machine";
  readonly memory?: number;
};

/** A workload whose host applies to virtual machines alone. */
export type HostedWorkload = {
  readonly id: string;
  readonly type: "container" | "vm";
  readonly host?: string;
};

/** A record of one choices field, for typing values by label or value. */
export type Kinded = { readonly id: string; readonly kind: string };
