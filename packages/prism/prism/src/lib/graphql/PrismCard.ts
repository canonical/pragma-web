import { graphql } from "react-relay";
import node from "./__generated__/PrismCard_node.graphql.js";

export type {
  PrismCard_node$data,
  PrismCard_node$key,
} from "./__generated__/PrismCard_node.graphql.js";

/**
 * What a card reads: every slot but the parent, with the default three
 * facts.
 */
export const prismCardFragment = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  fragment PrismCard_node on Node {
    uri
    ...PrismClasses_node
    _meta {
      slots {
        label
        category
        description
        location {
          ...PrismFact_fact
        }
        version {
          value
        }
        status {
          value
        }
        facts {
          name
          ...PrismFact_fact
        }
      }
    }
  }
`);
