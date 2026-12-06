import { graphql } from "react-relay";
import node from "./__generated__/PrismProse_mentions.graphql.js";

export type { PrismProse_mentions$key } from "./__generated__/PrismProse_mentions.graphql.js";

/**
 * The things a text mentions, each with the two names a link may give it:
 * its IRI and its compact name.
 */
export const prismProseFragment = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  fragment PrismProse_mentions on Node @relay(plural: true) {
    uri
    _meta {
      curie
    }
    ...PrismChip_node
  }
`);
