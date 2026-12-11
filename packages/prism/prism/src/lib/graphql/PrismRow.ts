import { graphql } from "react-relay";
import node from "./__generated__/PrismRow_node.graphql.js";

export type {
  PrismRow_node$data,
  PrismRow_node$key,
} from "./__generated__/PrismRow_node.graphql.js";

/**
 * What a row reads: the thing's label, category and status, with the label
 * of the thing a status names, since a row draws its status as text.
 */
export const prismRowFragment = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  fragment PrismRow_node on Node {
    uri
    ...PrismClasses_node
    _meta {
      curie
      slots {
        label
        category
        status {
          value
          node {
            _meta {
              curie
              slots {
                label
              }
            }
          }
        }
      }
    }
  }
`);
