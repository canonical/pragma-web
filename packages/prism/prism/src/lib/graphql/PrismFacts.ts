import { graphql } from "react-relay";
import node from "./__generated__/PrismFactsQuery.graphql.js";

export type { PrismFactsQuery } from "./__generated__/PrismFactsQuery.graphql.js";

/** The facts of one thing, for its facts view. */
export const prismFactsQuery = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  query PrismFactsQuery($uri: ID!, $first: Int!) {
    node(id: $uri) {
      uri
      _meta {
        slots {
          facts(first: $first) {
            name
            ...PrismFact_fact
          }
        }
      }
    }
  }
`);
