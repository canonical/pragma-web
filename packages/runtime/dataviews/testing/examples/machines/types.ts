/**
 * The example machines' shapes: each kind of record, the fields a source
 * orders by, and how a machine source is built.
 */

import type { SortTerm } from "../../../src/lib/index.js";
import type { machineCollection } from "./fixtures.js";

/**
 * One machine record, as a source would deliver it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Machine = {
  readonly id: string;
  readonly name: string;
  readonly status: "running" | "failed" | "pending";
  readonly region: string;
  readonly cores: number;
  readonly owner: string;
  readonly note: string;
};

/** One spare machine: its memory in MiB, an owner it may lack, its tags. */
export type SpareMachine = {
  readonly id: string;
  readonly name: string;
  readonly memory: number;
  readonly owner?: string;
  readonly tags: readonly string[];
};

/**
 * One machine as the query bar's stories list it, shaped after MAAS.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type BarMachine = {
  readonly id: string;
  readonly hostname: string;
  readonly status:
    | "deployed"
    | "ready"
    | "commissioning"
    | "allocated"
    | "broken";
  /** Memory in MiB. */
  readonly memory: number;
  readonly tags: readonly string[];
  readonly owner?: string;
  /** The calendar date it was last deployed. */
  readonly deployed: string;
};

/**
 * A field the source can order by — the only kind a story may sort. The
 * source orders by every field of its schema, so a column offering a sort
 * outside it would offer a dead control.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type SortableField =
  (typeof machineCollection.schema.fields)[number]["field"];

/** How a story's machine source is built. */
export type MachineSourceConfig = {
  /** The records; every machine by default. */
  readonly rows?: readonly Machine[] | undefined;
  /** The order the source documents for a query with no term; none by default. */
  readonly defaultSort?: readonly SortTerm<SortableField>[] | undefined;
};

/** One of the quick filters' machines: a bar machine in one of twelve pools. */
export type PooledMachine = BarMachine & {
  readonly pool: string;
};
