import { graphql } from "react-relay";
import node from "./__generated__/PrismArticleQuery.graphql.js";

export type { PrismArticleQuery } from "./__generated__/PrismArticleQuery.graphql.js";

/** The long text of one thing, for its article view. */
export const prismArticleQuery = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  query PrismArticleQuery($uri: ID!) {
    node(id: $uri) {
      uri
      _meta {
        definition
        slots {
          description
        }
      }
    }
  }
`);
