import { render, screen } from "@testing-library/react";
import { RelayEnvironmentProvider } from "react-relay";
import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment } from "../../testing/graph/index.js";
import { type PrismEntityQuery, prismEntityQuery } from "../graphql/index.js";
import Answer from "./Answer.js";
import { UNAVAILABLE } from "./constants.js";

function renderAnswer(
  hold?: () => Promise<void>,
  uri = "https://ds.canonical.com/Button",
) {
  const environment = createTestEnvironment({ hold });

  render(
    <RelayEnvironmentProvider environment={environment}>
      <Answer<PrismEntityQuery> query={prismEntityQuery} variables={{ uri }}>
        {({ node }) => <p>{node ? `Found ${node.uri}` : "Nothing"}</p>}
      </Answer>
    </RelayEnvironmentProvider>,
  );
}

describe("Answer", () => {
  it("fetches in the browser what the store does not hold, saying it is loading meanwhile", async () => {
    renderAnswer();

    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(
      await screen.findByText("Found https://ds.canonical.com/Button"),
    ).toBeTruthy();
  });

  it("draws an answer that names nothing as its children decide", async () => {
    renderAnswer(undefined, "https://example.com/none");

    expect(await screen.findByText("Nothing")).toBeTruthy();
  });

  it("says the graph did not answer when the query fails, without its words", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    renderAnswer(() => Promise.reject(new Error("secret upstream detail")));

    expect(await screen.findByRole("status")).toHaveTextContent(UNAVAILABLE);
    expect(screen.queryByText(/secret upstream detail/)).toBeNull();
    error.mockRestore();
  });
});
