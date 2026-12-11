import { type ReactElement, Suspense } from "react";
import { useRelayEnvironment } from "react-relay";
import {
  createOperationDescriptor,
  getRequest,
  type OperationType,
} from "relay-runtime";
import { useIsHydrating } from "../hydration/index.js";
import { AnswerBoundary, AnswerRead } from "./common/index.js";
import { LOADING, UNAVAILABLE } from "./constants.js";
import type { AnswerProps } from "./types.js";

/**
 * Draws a query's answer the way every lens page does. On the server and
 * while the browser hydrates it reads only what the store holds, so the
 * server never fetches and both draw the same markup; when the store does
 * not hold the answer, both draw `unavailable`. After hydration the query
 * reads the store or the network, so a page the server could not answer
 * fetches once in the browser. A failed query draws `unavailable`, never its
 * error. It renders no element of its own, only what it is given.
 */
export default function Answer<TQuery extends OperationType>({
  query,
  variables,
  children,
  unavailable = <p role="status">{UNAVAILABLE}</p>,
  loading = <p>{LOADING}</p>,
}: AnswerProps<TQuery>): ReactElement {
  const environment = useRelayEnvironment();
  const hydrating = useIsHydrating();
  const answered =
    environment.check(createOperationDescriptor(getRequest(query), variables))
      .status === "available";

  return (
    <AnswerBoundary fallback={unavailable} key={JSON.stringify(variables)}>
      <Suspense fallback={loading}>
        {hydrating && !answered ? (
          unavailable
        ) : (
          <AnswerRead<TQuery>
            fetchPolicy={hydrating ? "store-only" : "store-or-network"}
            query={query}
            variables={variables}
          >
            {children}
          </AnswerRead>
        )}
      </Suspense>
    </AnswerBoundary>
  );
}
