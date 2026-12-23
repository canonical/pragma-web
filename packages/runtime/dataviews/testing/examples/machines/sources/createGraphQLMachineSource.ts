import {
  createRelaySource,
  declareCapabilities,
  type Facet,
  type RelaySourceConfig,
  readSlice,
  type Source,
} from "../../../../src/lib/index.js";
import type { ApiScenario } from "../api/index.js";
import { machineCollection } from "../fixtures.js";
import type { Machine } from "../types.js";
import MachinesQuery from "./MachinesQuery.js";
import type { MachinesFetch, MachinesVariables, RelayClient } from "./types.js";

/**
 * What the GraphQL endpoint executes, and so all the parts may offer: the
 * statuses a machine is any or none of, bounds on cores, every text operator
 * on the name, text the region and the owner contain, text the owner — but
 * not the region — starts with, search over the name and the owner, one ordered term,
 * forward pages by cursor with no counts at all, and the facets of the status
 * and the cores.
 */
const GRAPHQL_CAPABILITIES = declareCapabilities(machineCollection, {
  filter: {
    status: ["isAny", "isNone"],
    cores: ["gte", "lte"],
    name: ["is", "isNot", "contains", "notContains", "startsWith", "endsWith"],
    region: ["contains"],
    owner: ["contains", "startsWith"],
  },
  search: ["name", "owner"],
  sort: {
    fields: ["name", "status", "cores", "region", "owner"],
    terms: 1,
    tiebreak: "opaque",
  },
  pagination: { kind: "cursor", backward: false, durable: false },
  facets: ["status", "cores"],
});

/** The compiled query's type, as the Relay compiler generates it. */
type MachinesOperation = {
  readonly response: {
    readonly machines: {
      readonly totalCount: number | null;
      readonly facets: Readonly<Record<string, Facet>> | null;
      readonly pageInfo: {
        readonly endCursor: string | null;
        readonly hasNextPage: boolean;
      };
      readonly edges: readonly { readonly node: Machine }[];
    };
  };
  readonly variables: MachinesVariables;
};

/** The page one operation is built for. */
type PageRequest = Parameters<
  RelaySourceConfig<MachinesOperation, Machine>["buildOperation"]
>[0];

/** One page's variables, read from the query by field. */
const readVariables = ({
  slice,
  first,
  after,
  facets,
}: PageRequest): MachinesVariables => {
  const { filters, search, sort } = readSlice(machineCollection, slice);
  return {
    first,
    after,
    where: {
      status:
        filters.status?.isAny === undefined ? null : [...filters.status.isAny],
      statusIsNone:
        filters.status?.isNone === undefined
          ? null
          : [...filters.status.isNone],
      coresGte: filters.cores?.gte ?? null,
      coresLte: filters.cores?.lte ?? null,
      nameIs: filters.name?.is ?? null,
      nameIsNot: filters.name?.isNot ?? null,
      nameContains: filters.name?.contains ?? null,
      nameNotContains: filters.name?.notContains ?? null,
      nameStartsWith: filters.name?.startsWith ?? null,
      nameEndsWith: filters.name?.endsWith ?? null,
      regionContains: filters.region?.contains ?? null,
      ownerContains: filters.owner?.contains ?? null,
      ownerStartsWith: filters.owner?.startsWith ?? null,
      search,
    },
    orderBy: sort.map(({ field, direction }) => ({
      field,
      direction: direction === "asc" ? "ASC" : "DESC",
    })),
    facets: [...facets],
  };
};

/**
 * How one scenario's operations are sent. The answer is
 * read, never trusted. One whose data holds something is passed on with any
 * errors beside it, as the partial answer it is, and Relay stores what it
 * holds. One that is not a JSON object, or whose data holds nothing, fails
 * the fetch in the endpoint's own words — its first error's message, its
 * status, or a sentence of its own — rather than in Relay's.
 *
 * @note Impure: the function it returns sends requests.
 */
const createMachinesFetch =
  (scenario: ApiScenario): MachinesFetch =>
  async (request, variables) => {
    const response = await fetch(
      new URL(`/graphql/${scenario}`, globalThis.location.href),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          query: request.text,
          operationName: request.name,
          variables,
        }),
      },
    );
    // A status text is empty over HTTP/2, so the status stands in for it.
    const statusReason =
      response.statusText || `the endpoint answered ${response.status}`;
    const body: unknown = await response.json().catch(() => null);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      throw new Error(
        response.ok
          ? "the endpoint answered without a JSON object"
          : statusReason,
      );
    }
    const data = "data" in body ? body.data : undefined;
    // Data that holds nothing — a failed nullable root field is answered as
    // null beside its error — is no page, so it fails like no data at all.
    if (
      typeof data === "object" &&
      data !== null &&
      Object.values(data).some((value) => value !== null && value !== undefined)
    ) {
      return { ...body, data: { ...data } };
    }
    const errors = "errors" in body ? body.errors : undefined;
    const [error]: readonly unknown[] = Array.isArray(errors) ? errors : [];
    if (error !== undefined) {
      const message =
        typeof error === "object" && error !== null && "message" in error
          ? error.message
          : undefined;
      throw new Error(
        typeof message === "string"
          ? message
          : "the endpoint answered with an error it did not describe",
      );
    }
    throw new Error(
      response.ok ? "the endpoint answered without data" : statusReason,
    );
  };

/**
 * A source over the GraphQL machine endpoint of one scenario, through a
 * Relay environment built once from the caller's own runtime: Relay's store
 * is the only cache.
 *
 * @note Impure: the source it returns sends requests.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createGraphQLMachineSource(
  scenario: ApiScenario,
  { createEnvironment, createOperation }: RelayClient,
): Source<Machine> {
  return createRelaySource<MachinesOperation, Machine>({
    capabilities: GRAPHQL_CAPABILITIES,
    environment: createEnvironment(createMachinesFetch(scenario)),
    buildOperation: (page) =>
      createOperation(MachinesQuery, readVariables(page)),
    readConnection: (data) => data.machines,
  });
}
