import { graphql } from "react-relay";
import node from "./__generated__/PrismClasses_node.graphql.js";

export type { PrismClasses_node$key } from "./__generated__/PrismClasses_node.graphql.js";

/**
 * A thing's identity and the chain of its classes, nearest first: its own
 * class, then every ancestor the provider lists in `superclasses`, nearest
 * first. An override and a home route are each looked up along this chain.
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
        }
      }
    }
  }
`);
