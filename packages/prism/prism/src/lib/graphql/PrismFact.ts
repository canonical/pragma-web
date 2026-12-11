import { graphql } from "react-relay";
import node from "./__generated__/PrismFact_fact.graphql.js";

export type { PrismFact_fact$key } from "./__generated__/PrismFact_fact.graphql.js";

/**
 * One value a thing shows: its property's name, its display value, and the
 * thing it names, drawn as a chip, when it names one.
 */
export const prismFactFragment = node;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  fragment PrismFact_fact on EntityFact {
    name
    value
    node {
      ...PrismChip_node
    }
  }
`);
