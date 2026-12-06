import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment, GraphSite } from "../../testing/graph/index.js";
import { warmSearch } from "../search/index.js";
import SearchPage from "./SearchPage.js";

/** The page as the server renders it, with no script to finish it. */
function renderOnServer(environment: ReturnType<typeof createTestEnvironment>) {
  return renderToString(
    <GraphSite environment={environment} url="/search?q=button">
      <SearchPage graph />
    </GraphSite>,
  );
}

describe("the search page on the server", () => {
  it("renders the things warm put in the store, asking the graph once", async () => {
    const hold = vi.fn(() => Promise.resolve());
    const environment = createTestEnvironment({ hold });

    await warmSearch(environment, "button");
    const html = renderOnServer(environment);

    expect(html).toContain("2 things match");
    expect(html).toContain("Button icon");
    expect(html).not.toContain("Searching");
    expect(hold).toHaveBeenCalledTimes(1);
  });

  it("says the search is unavailable when warm failed, and does not ask again", async () => {
    const hold = vi.fn(() => Promise.reject(new Error("the graph is down")));
    const environment = createTestEnvironment({ hold });

    await expect(warmSearch(environment, "button")).rejects.toThrow();
    const html = renderOnServer(environment);

    expect(html).toContain("Search is unavailable.");
    expect(html).not.toContain("Searching");
    expect(hold).toHaveBeenCalledTimes(1);
  });

  it("says the search is unavailable without warm, and never asks during the render", () => {
    const hold = vi.fn(() => Promise.resolve());
    const html = renderOnServer(createTestEnvironment({ hold }));

    expect(html).toContain("Search is unavailable.");
    expect(html).not.toContain("Searching");
    expect(hold).not.toHaveBeenCalled();
  });
});
