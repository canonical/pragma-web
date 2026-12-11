import { graphql } from "react-relay";
import node from "./__generated__/PrismChip_node.graphql.js";

export type {
  PrismChip_node$data,
  PrismChip_node$key,
} from "./__generated__/PrismChip_node.graphql.js";

/** What a chip reads: the thing's label. */
export const prismChipFragment = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  fragment PrismChip_node on Node {
    uri
    ...PrismClasses_node
    _meta {
      curie
      slots {
        label
      }
    }
  }
`);
