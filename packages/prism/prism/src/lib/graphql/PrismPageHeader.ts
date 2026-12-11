import { graphql } from "react-relay";
import node from "./__generated__/PrismPageHeader_node.graphql.js";

export type {
  PrismPageHeader_node$data,
  PrismPageHeader_node$key,
} from "./__generated__/PrismPageHeader_node.graphql.js";

/**
 * What a page header reads: the label, category, location, version, status
 * and description, and the thing's parents three deep. Parents may form a
 * cycle, so the walk stops at a fixed depth, and the header stops earlier at
 * the first thing it has already shown.
 */
export const prismPageHeaderFragment = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  fragment PrismPageHeader_node on Node {
    uri
    ...PrismClasses_node
    _meta {
      curie
      slots {
        label
        category
        description
        location {
          ...PrismFact_fact
        }
        version {
          ...PrismFact_fact
        }
        status {
          ...PrismFact_fact
        }
        parent {
          node {
            uri
            ...PrismChip_node
            _meta {
              slots {
                parent {
                  node {
                    uri
                    ...PrismChip_node
                    _meta {
                      slots {
                        parent {
                          node {
                            uri
                            ...PrismChip_node
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);
