import { graphql } from "react-relay";
import node from "./__generated__/PrismSearchQuery.graphql.js";

export type { PrismSearchQuery } from "./__generated__/PrismSearchQuery.graphql.js";

/** The things whose text matches the reader's words, each drawn as a row. */
export const prismSearchQuery = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  query PrismSearchQuery($text: String!, $first: Int!) {
    search(text: $text, first: $first) {
      edges {
        node {
          uri
          ...PrismClasses_node
          ...PrismRow_node
        }
      }
    }
  }
`);
