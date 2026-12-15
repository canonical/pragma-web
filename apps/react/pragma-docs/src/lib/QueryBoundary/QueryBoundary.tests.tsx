import { act } from "@testing-library/react";
import { use } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { RelayEnvironmentProvider } from "react-relay";
import { afterEach, describe, expect, it } from "vitest";
import { createEnvironment } from "#relay";
import componentProbeQueryNode from "#relay/__generated__/ComponentProbeQuery.graphql.js";
import componentProbeAnswer from "../../domains/playground/__fixtures__/componentProbeAnswer.js";
import QueryBoundary from "./QueryBoundary.js";

const variables = { uri: "ds:global.component.button", count: 12 };
const neverSettles = new Promise<never>(() => {});
let suspendInBrowser = false;

/** The server's content; in the browser it waits on data that never comes. */
function Content() {
  if (suspendInBrowser) use(neverSettles);
  return <p>The server's content</p>;
}

describe("QueryBoundary", () => {
  afterEach(() => {
    suspendInBrowser = false;
    document.body.innerHTML = "";
  });

  it("keeps the server's content while its query is still hydrating", async () => {
    const environment = createEnvironment({
      graphqlUrl: "http://localhost/graphql",
      records: [
        {
          operation: { kind: "query", name: "ComponentProbeQuery" },
          variables,
          payload: componentProbeAnswer,
        },
      ],
    });
    const page = (
      <RelayEnvironmentProvider environment={environment}>
        <QueryBoundary
          error={<p>Failed</p>}
          loading={<p>Loading…</p>}
          query={componentProbeQueryNode}
          variables={variables}
        >
          <Content />
        </QueryBoundary>
      </RelayEnvironmentProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    const serverContent = container.querySelector("p");
    expect(serverContent?.textContent).toBe("The server's content");

    suspendInBrowser = true;
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, page);
    });

    expect(container.querySelector("p")).toBe(serverContent);
    expect(container.textContent).not.toContain("Loading…");
    act(() => root?.unmount());
  });
});
