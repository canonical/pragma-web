import type { ReactNode } from "react";
import type {
  FetchPolicy,
  GraphQLTaggedNode,
  OperationType,
} from "relay-runtime";

export type AnswerReadProps<TQuery extends OperationType> = {
  /** The query to read. */
  readonly query: GraphQLTaggedNode;
  /** Its variables. */
  readonly variables: TQuery["variables"];
  /** Where it may read from: the store only, or the store or the network. */
  readonly fetchPolicy: FetchPolicy;
  /** Draws the answer. */
  readonly children: (answer: TQuery["response"]) => ReactNode;
};
