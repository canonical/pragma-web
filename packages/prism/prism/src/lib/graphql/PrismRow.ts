import { graphql } from "react-relay";
import node from "./__generated__/PrismRow_node.graphql.js";

export type {
  PrismRow_node$data,
  PrismRow_node$key,
} from "./__generated__/PrismRow_node.graphql.js";

/** What a row reads: the thing's label, category and status. */
export const prismRowFragment = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  fragment PrismRow_node on Node {
    uri
    ...PrismClasses_node
    _meta {
      slots {
        label
        category
        status {
          value
        }
      }
    }
  }
`);
