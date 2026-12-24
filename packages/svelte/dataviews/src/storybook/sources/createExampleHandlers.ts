import { answerExampleRequest } from "@canonical/dataviews-core/testing";
import { delay, http, type RequestHandler } from "msw";

/** How the example API's handlers are built. */
type ExampleHandlersConfig = {
  /** Milliseconds every answer waits before it is sent; none by default. */
  readonly latency?: number | undefined;
};

/**
 * The example API's two endpoints as Mock Service Worker handlers: the REST
 * one and the GraphQL one, each under every scenario.
 *
 * @note Impure: its handlers wait on timers before they answer.
 */
export default function createExampleHandlers({
  latency = 0,
}: ExampleHandlersConfig = {}): readonly RequestHandler[] {
  const answer = async ({ request }: { readonly request: Request }) => {
    await delay(latency);
    return answerExampleRequest(request);
  };
  return [
    http.get("*/api/:scenario/machines", answer),
    http.post("*/graphql/:scenario", answer),
  ];
}
