import { graphql } from "react-relay";
import node from "./__generated__/MentionsTestQuery.graphql.js";

export type { MentionsTestQuery } from "./__generated__/MentionsTestQuery.graphql.js";

/** Two things a text may mention, as a page would ask for them. */
export const mentionsTestQuery = node;

// Read by relay-compiler only.
void (() => graphql`
  query MentionsTestQuery($first: ID!, $second: ID!) {
    first: node(id: $first) {
      ...PrismProse_mentions
    }
    second: node(id: $second) {
      ...PrismProse_mentions
    }
  }
`);
