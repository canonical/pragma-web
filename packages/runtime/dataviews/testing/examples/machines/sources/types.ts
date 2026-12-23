/** The GraphQL source's shapes: what it asks, and the Relay it asks through. */

import type { RelaySourceConfig } from "../../../../src/lib/index.js";
import type MachinesQuery from "./MachinesQuery.js";

/** The filter input of a GraphQL `machines` query. */
type MachineWhere = {
  readonly status?: readonly string[] | null | undefined;
  readonly statusIsNone?: readonly string[] | null | undefined;
  readonly coresGte?: number | null | undefined;
  readonly coresLte?: number | null | undefined;
  readonly nameIs?: string | null | undefined;
  readonly nameIsNot?: string | null | undefined;
  readonly nameContains?: string | null | undefined;
  readonly nameNotContains?: string | null | undefined;
  readonly nameStartsWith?: string | null | undefined;
  readonly nameEndsWith?: string | null | undefined;
  readonly regionContains?: string | null | undefined;
  readonly ownerContains?: string | null | undefined;
  readonly ownerStartsWith?: string | null | undefined;
  readonly search?: string | null | undefined;
};

/** One ordered term of a GraphQL `orderBy`. */
type MachineOrder = {
  readonly field: string;
  readonly direction: "ASC" | "DESC";
};

/** The variables of the GraphQL `MachinesQuery`. */
export type MachinesVariables = {
  readonly first: number;
  readonly after: string | null;
  readonly where: MachineWhere | null;
  readonly orderBy: readonly MachineOrder[] | null;
  readonly facets: readonly string[];
};

/** The endpoint's answer: its data, whatever errors came beside it. */
export type MachinesAnswer = {
  readonly data: Record<string, unknown>;
};

/** Send one operation, by its name and its text. */
export type MachinesFetch = (
  request: {
    readonly name: string;
    readonly text: string | null | undefined;
  },
  variables: object,
) => Promise<MachinesAnswer>;

/**
 * What the GraphQL source needs of Relay, handed in so that this package
 * imports none of it.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type RelayClient = {
  /** Build an environment whose network sends operations through `fetch`. */
  readonly createEnvironment: (
    fetch: MachinesFetch,
  ) => RelaySourceConfig["environment"];
  /** Describe one operation: Relay's `createOperationDescriptor`. */
  readonly createOperation: (
    request: typeof MachinesQuery,
    variables: MachinesVariables,
  ) => ReturnType<RelaySourceConfig["buildOperation"]>;
};
