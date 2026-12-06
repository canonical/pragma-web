import contract from "@canonical/prism-contract/schema/contract.graphql?raw";
import { buildSchema, extendSchema, type GraphQLSchema, parse } from "graphql";
import search from "../schema/search.graphql?raw";
import slots from "../schema/slots.graphql?raw";

/**
 * The type the fixtures' things have. The contract names no concrete type
 * but `OntologyClass`; a provider adds its own, and so do the tests.
 */
const fixtureTypes = /* GraphQL */ `
  type TestThing implements Node {
    uri: ID!
    _meta: EntityMeta!
  }
`;

/**
 * The contract with slots and the search field: the schema the engine's
 * queries are written against, made executable over the fixtures.
 */
export const testSchema: GraphQLSchema = extendSchema(
  buildSchema(contract),
  parse([slots, search, fixtureTypes].join("\n")),
);
