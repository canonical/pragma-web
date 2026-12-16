import type { ReactNode } from "react";
import { useLazyLoadQuery } from "react-relay";
import type { OperationType } from "relay-runtime";
import type { AnswerReadProps } from "./types.js";

/**
 * Reads a query with the fetch policy `Answer` chose and draws its answer.
 * It renders no element of its own.
 */
export default function AnswerRead<TQuery extends OperationType>({
  query,
  variables,
  fetchPolicy,
  children,
}: AnswerReadProps<TQuery>): ReactNode {
  return children(useLazyLoadQuery<TQuery>(query, variables, { fetchPolicy }));
}
