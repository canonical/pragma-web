import { render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { RelayEnvironmentProvider } from "react-relay";
import { describe, expect, it } from "vitest";
import { createTestEnvironment } from "../../../../testing/graph/index.js";
import {
  type PrismEntityQuery,
  prismEntityQuery,
} from "../../../graphql/index.js";
import AnswerRead from "./AnswerRead.js";

describe("AnswerRead", () => {
  it("reads the query with the policy it is given and draws the answer", async () => {
    render(
      <RelayEnvironmentProvider environment={createTestEnvironment()}>
        <Suspense fallback={<p>Waiting</p>}>
          <AnswerRead<PrismEntityQuery>
            fetchPolicy="store-or-network"
            query={prismEntityQuery}
            variables={{ uri: "https://ds.canonical.com/Button" }}
          >
            {({ node }) => <p>{`Read ${node?.uri}`}</p>}
          </AnswerRead>
        </Suspense>
      </RelayEnvironmentProvider>,
    );

    expect(
      await screen.findByText("Read https://ds.canonical.com/Button"),
    ).toBeTruthy();
  });
});
