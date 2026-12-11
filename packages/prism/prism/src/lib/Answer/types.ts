import type { ReactNode } from "react";
import type { GraphQLTaggedNode, OperationType } from "relay-runtime";

export type AnswerProps<TQuery extends OperationType> = {
  /** The query to answer. */
  readonly query: GraphQLTaggedNode;
  /** Its variables. */
  readonly variables: TQuery["variables"];
  /** Draws the answer. */
  readonly children: (answer: TQuery["response"]) => ReactNode;
  /**
   * What stands in when the answer is not there or the query failed; a
   * status saying the graph did not answer by default.
   */
  readonly unavailable?: ReactNode;
  /** What stands in while the browser fetches; "Loading…" by default. */
  readonly loading?: ReactNode;
};
