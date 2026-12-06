import { type ReactElement, Suspense } from "react";
import { useRelayEnvironment } from "react-relay";
import {
  createOperationDescriptor,
  getRequest,
  type OperationType,
} from "relay-runtime";
import AnswerBoundary from "./AnswerBoundary.js";
import type { AnswerProps } from "./types.js";
import useIsHydrating from "./useIsHydrating.js";

/**
 * Draws a query's answer the way every page of the engine does. On the server
 * and while the browser hydrates it reads only what the store holds, so the
 * server never fetches and both draw the same markup; when the store does not
 * hold the answer, both draw `unavailable`. After hydration the query reads
 * the store or the network, so a page the server could not answer fetches
 * once in the browser. A failed query draws `unavailable`, never its error.
 */
export default function Answer<TQuery extends OperationType>({
  query,
  variables,
  unavailable,
  loading,
  children,
}: AnswerProps<TQuery>): ReactElement {
  const environment = useRelayEnvironment();
  const hydrating = useIsHydrating();
  const answered =
    environment.check(createOperationDescriptor(getRequest(query), variables))
      .status === "available";

  return (
    <AnswerBoundary fallback={unavailable} key={JSON.stringify(variables)}>
      <Suspense fallback={loading}>
        {!hydrating
          ? children("store-or-network")
          : answered
            ? children("store-only")
            : unavailable}
      </Suspense>
    </AnswerBoundary>
  );
}
