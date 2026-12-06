import { graphql } from "react-relay";
import listQuery from "./__generated__/PrismEntityListQuery.graphql.js";

export type {
  PrismEntityListQuery,
  PrismEntityListQuery$data,
} from "./__generated__/PrismEntityListQuery.graphql.js";

/**
 * One page of the things of a class, for the list of an entity lens: forward
 * with `first` and `after`, or back with `last` and `before`, with what the
 * page's links and its count need.
 */
export const prismEntityListQuery = listQuery;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  query PrismEntityListQuery(
    $class: String!
    $first: Int
    $after: String
    $last: Int
    $before: String
  ) {
    ontologyClass(uri: $class) {
      uri
      _meta {
        curie
      }
      instanceCount
      instances(first: $first, after: $after, last: $last, before: $before) {
        edges {
          node {
            uri
            _meta {
              curie
              slots {
                label
                category
                status {
                  value
                }
              }
            }
            ...PrismCard_node
            ...PrismChip_node
          }
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
          startCursor
          endCursor
        }
      }
    }
  }
`);
