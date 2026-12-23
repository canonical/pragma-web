/** A reference case as data: where it starts, what happens, what then holds. */

import type { Collection } from "../../../src/lib/collection/index.js";
import type { DataViewsMessages } from "../../../src/lib/messages/index.js";
import type {
  PreferencePatch,
  ViewPresentation,
} from "../../../src/lib/presentation/index.js";
import type {
  Predicate,
  PredicateOperator,
  SortTerm,
} from "../../../src/lib/query/index.js";
import type { RowRecord } from "../../../src/lib/rows/index.js";
import type { ApiScenario } from "../../examples/machines/api/index.js";
import type { Scenario } from "../types.js";

/** The page a scenario asks a binding to mount. */
export type ScenarioSetup = Parameters<Parameters<Scenario["run"]>[0]>[0];

/**
 * A control a case names: its role, its name, and the states it is known by,
 * as the driver lists them. A null name matches any.
 */
export type CaseControl = readonly [
  role: string,
  name: string | null,
  states?: Readonly<Record<string, unknown>>,
];

/** The records a case runs over: their collection and the rows themselves. */
export type CaseRecords = {
  readonly collection: Collection;
  readonly rows: readonly RowRecord[];
};

/** A saved view a case starts with. */
export type CaseView = {
  readonly id: string;
  readonly name: string;
  readonly query: string;
  readonly presentation?: ViewPresentation;
};

/** What the source answers a request with, where a case answers by hand. */
export type CaseAnswer =
  | {
      /** The records of the page: one of the case's by its id, or another. */
      readonly rows: readonly (string | RowRecord)[];
      /** How many match in all; `atLeast` where the source knows no more. */
      readonly total: number | { readonly atLeast: number };
      /** The options of each counted field, each with its count. */
      readonly facets?: Readonly<
        Record<string, Readonly<Record<string, number>>>
      >;
      /** The token of the next page. */
      readonly next?: string;
    }
  /** The request failed, with why. */
  | { readonly failed: string }
  | { readonly forbidden: true };

/** Where a case starts. */
export type CaseGiven = {
  readonly records: CaseRecords;
  /** The parts on the page, in order. */
  readonly parts: ScenarioSetup["parts"];
  /** The query in memory. */
  readonly query?: string;
  /** The query in an address, which parts may link to. */
  readonly url?: string;
  /** True where the case answers each request itself. */
  readonly manual?: boolean;
  /**
   * The example API's scenario that answers each request, in place of the
   * records: "live" answers, "first-page-only" fails past the first page.
   */
  readonly endpoint?: ApiScenario;
  /** The fields counted beside the rows. */
  readonly facets?: readonly string[];
  /** The operators each field takes; every one its kind has when left out. */
  readonly operators?: Readonly<Record<string, readonly PredicateOperator[]>>;
  /** How many terms the source sorts by; no limit when left out. */
  readonly sortTerms?: number;
  readonly defaultSort?: readonly SortTerm[];
  /** True where pages are reached by the source's own tokens. */
  readonly cursors?: boolean;
  /** One conjunct the source refuses, spelled as `filter` spells one. */
  readonly refusing?: { readonly conjunct: string; readonly reason: string };
  readonly messages?: Partial<DataViewsMessages>;
  readonly preferences?: PreferencePatch;
  readonly selection?: readonly string[];
  readonly views?: readonly CaseView[];
  /** Why the saved views cannot be read, until a step says they can. */
  readonly unreadableViews?: string;
  /** False where the page is the server's, until a step starts the scripts. */
  readonly scripts?: boolean;
  readonly width?: number;
  readonly focus?: CaseControl;
  /** False where the source cannot search. */
  readonly searchable?: boolean;
  /** A second page over the same provider, beside the first. */
  readonly beside?: Pick<CaseGiven, "parts" | "messages">;
};

/** What the reader does, or what happens to the page. */
export type PageStep =
  | { readonly press: CaseControl }
  | { readonly focus: CaseControl }
  | { readonly type: string; readonly on: CaseControl }
  | {
      readonly key: string;
      /** The control that takes the focus first; where it is when left out. */
      readonly on?: CaseControl;
      readonly shift?: boolean;
      /** Ctrl, Meta or Alt is held. */
      readonly modified?: boolean;
      /** An input method's key, as Safari sends the one that ends its text. */
      readonly composing?: boolean;
      /** Which way the page's text runs; left to right when left out. */
      readonly direction?: "rtl";
    }
  | { readonly leave: true }
  | { readonly resize: number }
  | { readonly hydrate: true };

/** What the application, the source or another tab does. */
export type WorldStep =
  | { readonly answer: CaseAnswer }
  | { readonly navigate: string }
  | { readonly refresh: true }
  | { readonly setSearch: string }
  | { readonly setPredicate: Predicate }
  /** The query takes filters its source declares no control for. */
  | { readonly adopt: readonly Predicate[] }
  | { readonly select: readonly string[] }
  | { readonly openView: string }
  /** The saved views can be read from here on. */
  | { readonly allowViews: true }
  /** Another tab gives the view another query. */
  | { readonly changeView: string; readonly query: string };

/** One step of a case; `check` says what holds part-way. */
export type CaseStep =
  | PageStep
  | WorldStep
  /** The reader does it on the second page. */
  | { readonly beside: PageStep }
  | { readonly check: CaseExpectation };

/** What the store, the address and the source say, as a case spells it. */
export type StageReading = {
  /** Each conjunct as `field operator operands`, in any order. */
  readonly filter: readonly string[];
  /** Each term as `field direction`. */
  readonly sort: readonly string[];
  readonly search: string | null;
  readonly page: number;
  readonly size: number;
  readonly cursor: string | null;
  /** How many parameters of the address were refused. */
  readonly refused: number;
  readonly selection: readonly string[];
  readonly preferences: ViewPresentation;
  readonly url: string;
  /** How many requests were made since the case began. */
  readonly requests: number;
  /** How the address moved since the case began. */
  readonly history: readonly string[];
};

/** What must hold of one page: only what is said is checked. */
type PageExpectation = {
  /** Each is on the page, with the states said. */
  readonly controls?: readonly CaseControl[];
  readonly absent?: readonly CaseControl[];
  /** How many there are of each. */
  readonly counts?: readonly (readonly [control: CaseControl, count: number])[];
  /** Null where the focus is on none of the parts. */
  readonly focus?: readonly [role: string, name: string | null] | null;
  /** How many rows the table shows. */
  readonly rows?: number;
  /** The columns shown, in order, by the table's name. */
  readonly columns?: Readonly<Record<string, readonly string[]>>;
  readonly shown?: readonly string[];
  readonly hidden?: readonly string[];
  /** Everything announced since the case began. */
  readonly said?: readonly string[];
  /** Each was announced exactly once since the case began. */
  readonly saidOnce?: readonly string[];
};

/** What must hold: only what is said is checked. */
export type CaseExpectation = Partial<StageReading> &
  PageExpectation & {
    /** What holds of the second page. */
    readonly beside?: PageExpectation;
    /** Why a part refuses to mount: part of the error's own words. */
    readonly mountFails?: string;
  };

/** One reference case. */
export type ScenarioCase = Pick<Scenario, "id" | "title" | "part"> & {
  readonly given: CaseGiven;
  readonly steps: readonly CaseStep[];
  readonly expect: CaseExpectation;
};
