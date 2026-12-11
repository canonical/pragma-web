import type { ReactNode } from "react";
import type { GraphQLTaggedNode, Variables } from "relay-runtime";

export interface QueryBoundaryProps {
  /** The page's one query, as its content reads it. */
  readonly query: GraphQLTaggedNode;
  /** The query's variables, as its content reads it. */
  readonly variables: Variables;
  /** What shows while the answer is missing: on the server, and while loading. */
  readonly loading: ReactNode;
  /** What shows when the query fails; it carries no upstream text. */
  readonly error: ReactNode;
  /** The content that reads the query. */
  readonly children: ReactNode;
}
