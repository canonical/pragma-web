import { act, screen, waitFor } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import type { Environment } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestEnvironment, GraphSite } from "../../testing/graph/index.js";
import { warmSearch } from "../search/index.js";
import SearchPage from "./SearchPage.js";

const url = "/search?q=button";
const page = (environment: Environment) => (
  <GraphSite environment={environment} url={url}>
    <SearchPage graph />
  </GraphSite>
);

const roots: Root[] = [];
const containers: HTMLElement[] = [];

afterEach(async () => {
  for (const root of roots.splice(0)) {
    await act(async () => root.unmount());
  }
  for (const container of containers.splice(0)) container.remove();
});

/**
 * Render the page on the server, then hydrate that HTML in the browser
 * from the records the server sent, recording every error React recovers
 * from.
 */
async function serveThenHydrate({
  warm,
  serverHold = () => Promise.resolve(),
  browserHold = () => Promise.resolve(),
}: {
  readonly warm: boolean;
  readonly serverHold?: () => Promise<void>;
  readonly browserHold?: () => Promise<void>;
}) {
  const server = createTestEnvironment({ hold: serverHold });

  if (warm) await warmSearch(server, "button").catch(() => {});

  const html = renderToString(page(server));
  const records = server.getStore().getSource().toJSON() as RecordMap;
  const browserFetches = vi.fn(browserHold);
  const browser = createTestEnvironment({ hold: browserFetches, records });
  const onRecoverableError = vi.fn();
  const container = document.createElement("div");

  container.innerHTML = html;
  document.body.append(container);
  containers.push(container);
  await act(async () => {
    roots.push(hydrateRoot(container, page(browser), { onRecoverableError }));
  });

  return { html, browserFetches, onRecoverableError };
}

describe("the search page hydrating what the server rendered", () => {
  it("hydrates warmed results with no error and no fetch", async () => {
    const { html, browserFetches, onRecoverableError } = await serveThenHydrate(
      { warm: true },
    );

    expect(html).toContain("2 things match");
    expect(screen.getByText(/2 things match/)).toBeTruthy();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(browserFetches).not.toHaveBeenCalled();
  });

  it("hydrates the unavailable message after a failed warm, then fetches once and shows the results", async () => {
    const { html, browserFetches, onRecoverableError } = await serveThenHydrate(
      {
        warm: true,
        serverHold: () => Promise.reject(new Error("the graph is down")),
      },
    );

    expect(html).toContain("Search is unavailable.");
    expect(await screen.findByText(/2 things match/)).toBeTruthy();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(browserFetches).toHaveBeenCalledTimes(1);
  });

  it("hydrates the unavailable message without warm, and keeps it when the browser's search fails too", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { html, browserFetches, onRecoverableError } = await serveThenHydrate(
      {
        warm: false,
        browserHold: () => Promise.reject(new Error("the graph is down")),
      },
    );

    expect(html).toContain("Search is unavailable.");
    await waitFor(() => expect(browserFetches).toHaveBeenCalled());
    await waitFor(() => {
      expect(screen.getByText("Search is unavailable.")).toBeTruthy();
      expect(screen.queryByText("Searching…")).toBeNull();
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
