import { renderToString } from "react-dom/server";
import { RelayEnvironmentProvider } from "react-relay";
import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment } from "../../testing/graph/index.js";
import { type PrismEntityQuery, prismEntityQuery } from "../graphql/index.js";
import { warmQuery } from "../warmQuery/index.js";
import Answer from "./Answer.js";

const variables = { uri: "https://ds.canonical.com/Button" };

function renderAnswer(environment = createTestEnvironment()) {
  return renderToString(
    <RelayEnvironmentProvider environment={environment}>
      <Answer<PrismEntityQuery>
        loading={<p>Waiting</p>}
        query={prismEntityQuery}
        unavailable={<p>Not here</p>}
        variables={variables}
      >
        {({ node }) => <p>{`Found ${node?.uri}`}</p>}
      </Answer>
    </RelayEnvironmentProvider>,
  );
}

describe("Answer on the server", () => {
  it("draws what the store holds", async () => {
    const environment = createTestEnvironment();

    await warmQuery<PrismEntityQuery>(environment, prismEntityQuery, variables);

    expect(renderAnswer(environment)).toContain(
      "Found https://ds.canonical.com/Button",
    );
  });

  it("draws what stands in, and never fetches, when the store does not hold the answer", () => {
    const hold = vi.fn(() => Promise.resolve());
    const html = renderAnswer(createTestEnvironment({ hold }));

    expect(html).toContain("Not here");
    expect(hold).not.toHaveBeenCalled();
  });
});
