import { graphql } from "graphql";
import {
  Environment,
  type GraphQLResponse,
  Network,
  RecordSource,
  Store,
} from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import { type TestThing, things } from "./fixtures.js";
import {
  findOntologyClass,
  findOntologyProperty,
  ontologies,
} from "./ontology.js";
import { testSchema } from "./schema.js";

const matches = (thing: TestThing, words: string): boolean =>
  [thing._meta.slots.label, thing._meta.curie, thing._meta.slots.description]
    .filter((text): text is string => Boolean(text))
    .some((text) => text.toLocaleLowerCase().includes(words));

/** The root fields, answered from the fixtures. */
const rootValue = {
  node: ({ id }: { readonly id: string }) =>
    things.get(id) ?? findOntologyClass(id),
  ontologies: () => ontologies,
  ontologyClass: ({ uri }: { readonly uri: string }) => findOntologyClass(uri),
  ontologyProperty: ({ uri }: { readonly uri: string }) =>
    findOntologyProperty(uri),
  search: ({
    text,
    first,
  }: {
    readonly text: string;
    readonly first: number;
  }) => {
    const words = text.trim().toLocaleLowerCase();
    const found = words
      ? [...things.values()].filter((thing) => matches(thing, words))
      : [];

    return {
      edges: found.slice(0, first).map((node) => ({ node, cursor: node.uri })),
      pageInfo: { hasNextPage: found.length > first, hasPreviousPage: false },
    };
  },
};

/**
 * A Relay environment whose network runs each operation, by its text,
 * against the test schema and the fixtures, in the same process. Records
 * are keyed by `uri`, as a site's environment keys them, and the store can
 * start from given records. `hold`, when given,
 * is awaited before each answer, so a test can decide when one arrives.
 */
export default function createTestEnvironment({
  hold,
  records,
}: {
  readonly hold?: (
    variables: Readonly<Record<string, unknown>>,
  ) => Promise<void>;
  /** Records to start the store with, as a browser starts from the server's. */
  readonly records?: RecordMap;
} = {}): Environment {
  return new Environment({
    getDataID: (value: { readonly [key: string]: unknown }) =>
      typeof value.uri === "string" ? value.uri : undefined,
    network: Network.create(async (operation, variables) => {
      await hold?.(variables);

      return (await graphql({
        schema: testSchema,
        source: operation.text ?? "",
        variableValues: variables,
        rootValue,
      })) as GraphQLResponse;
    }),
    store: new Store(new RecordSource(records)),
  });
}
