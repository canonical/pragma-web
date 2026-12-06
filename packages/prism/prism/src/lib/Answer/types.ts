import type { ReactNode } from "react";
import type {
  FetchPolicy,
  GraphQLTaggedNode,
  OperationType,
} from "relay-runtime";

export interface AnswerProps<TQuery extends OperationType> {
  /** The query the children read. */
  readonly query: GraphQLTaggedNode;
  /** Its variables, exactly as the children pass them. */
  readonly variables: TQuery["variables"];
  /** What stands in when the answer is not there or the query failed. */
  readonly unavailable: ReactNode;
  /** What stands in while the browser fetches. */
  readonly loading: ReactNode;
  /** Draws the answer, reading the query with the given fetch policy. */
  readonly children: (fetchPolicy: FetchPolicy) => ReactNode;
}

export interface AnswerBoundaryProps {
  readonly fallback: ReactNode;
  readonly children: ReactNode;
}

export interface AnswerBoundaryState {
  readonly failed: boolean;
}
