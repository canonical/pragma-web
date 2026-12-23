import { storyMachines } from "../fixtures.js";
import createExampleApi from "./createExampleApi.js";

const answer = createExampleApi(storyMachines);

/**
 * Answer a request to the example API, as the platform's own `Request` and
 * `Response`, so a story hands it to any mock server. It serves the example
 * machines at `GET /api/<scenario>/machines` and `POST /graphql/<scenario>`,
 * under any origin. The scenario chooses how the endpoint behaves: `live`
 * answers, `unanswered` never does, `down` fails every request, and
 * `first-page-only` fails every request past the first page. Any other
 * request is answered 404, and any GraphQL operation but `MachinesQuery` 400.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function answerExampleRequest(
  request: Request,
): Promise<Response> {
  return answer(request);
}
