import { graphql } from "react-relay";
import node from "./__generated__/ThingTestQuery.graphql.js";

export type { ThingTestQuery } from "./__generated__/ThingTestQuery.graphql.js";

/** One thing, with every projection's fragment, as a page would ask for it. */
export const thingTestQuery = node;

// Read by relay-compiler only.
void (() => graphql`
  query ThingTestQuery($id: ID!) {
    node(id: $id) {
      ...PrismChip_node
      ...PrismRow_node
      ...PrismCard_node
      ...PrismPageHeader_node
    }
  }
`);
