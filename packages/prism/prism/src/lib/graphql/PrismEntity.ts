import { graphql } from "react-relay";
import node from "./__generated__/PrismEntityQuery.graphql.js";

export type { PrismEntityQuery } from "./__generated__/PrismEntityQuery.graphql.js";

/** One thing, for the header its views share. */
export const prismEntityQuery = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  query PrismEntityQuery($uri: ID!) {
    node(id: $uri) {
      uri
      ...PrismPageHeader_node
    }
  }
`);
