import { graphql } from "react-relay";
import listFragment from "./__generated__/PrismEntityList_class.graphql.js";
import listQuery from "./__generated__/PrismEntityListQuery.graphql.js";

export type { PrismEntityList_class$key } from "./__generated__/PrismEntityList_class.graphql.js";
export type { PrismEntityListPaginationQuery } from "./__generated__/PrismEntityListPaginationQuery.graphql.js";
export type { PrismEntityListQuery } from "./__generated__/PrismEntityListQuery.graphql.js";

/** The things of one class, a page at a time, for the list of an entity lens. */
export const prismEntityListQuery = listQuery;

/** The class's things, paged: each one's row, its card and its plain slots. */
export const prismEntityListFragment = listFragment;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  query PrismEntityListQuery($class: String!) {
    ontologyClass(uri: $class) {
      uri
      ...PrismEntityList_class
    }
  }
`);

void (() => graphql`
  fragment PrismEntityList_class on OntologyClass
  @refetchable(queryName: "PrismEntityListPaginationQuery")
  @argumentDefinitions(
    count: { type: "Int", defaultValue: 100 }
    cursor: { type: "String" }
  ) {
    instances(first: $count, after: $cursor)
      @connection(key: "PrismEntityList_instances") {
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
    }
  }
`);
