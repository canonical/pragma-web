import { graphql } from "react-relay";
import node from "./__generated__/PrismClasses_node.graphql.js";

export type { PrismClasses_node$key } from "./__generated__/PrismClasses_node.graphql.js";

/**
 * A thing's identity, its class and every ancestor of that class, each with
 * how many ancestors it has in turn, from which the engine orders them
 * nearest first. An override and a home route are each looked up along that
 * order.
 */
export const prismClassesFragment = node;

// relay-compiler reads this tag; the module exports the compiled artifact, so
// neither the engine nor a site needs a bundler transform. Never invoked.
void (() => graphql`
  fragment PrismClasses_node on Node {
    uri
    _meta {
      type {
        uri
        _meta {
          curie
        }
        superclasses {
          uri
          _meta {
            curie
          }
          superclasses {
            uri
          }
        }
      }
    }
  }
`);
