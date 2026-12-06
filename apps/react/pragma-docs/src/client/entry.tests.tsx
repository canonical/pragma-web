/**
 * The page as a browser receives it: the real server step renders it, and
 * the real browser entry hydrates it. Each test fails on a hydration
 * mismatch, and the first fails on any request the browser makes before the
 * reader does anything.
 */

import { readFileSync } from "node:fs";
import { INITIAL_DATA_KEY } from "@canonical/react-ssr/renderer/constants";
import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import componentProbeAnswer from "../domains/playground/__fixtures__/componentProbeAnswer.js";
import page from "../server/page.js";

const indexHtml = readFileSync("index.html", "utf-8");

/** A graph endpoint answering every operation with `payload`. */
const graphAnswering = (payload: unknown) =>
  vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    Response.json(payload),
  );

/**
 * Render `path` with the real server step and load the result into the
 * test's document, as a browser receives it: `#root` from the server's HTML,
 * and the embedded page data on `window`.
 */
async function loadServerPage(path: string): Promise<string> {
  // Components tell the server from the browser by `document` and `window`;
  // hide both while the server renders, so the HTML is the server's.
  vi.stubGlobal("document", undefined);
  vi.stubGlobal("window", undefined);
  const html = await page(new Request(`http://localhost${path}`), indexHtml)
    .then((response) => response.text())
    .finally(() => {
      vi.unstubAllGlobals();
    });

  const parsed = new DOMParser().parseFromString(html, "text/html");
  const embedded = html.match(
    new RegExp(
      `window\\.${INITIAL_DATA_KEY}\\s*=\\s*(\\{.*?\\});?\\s*</script>`,
    ),
  )?.[1];

  expect(embedded, "the page embeds its data").toBeTruthy();
  Reflect.set(window, INITIAL_DATA_KEY, JSON.parse(embedded ?? "null"));
  document.body.innerHTML = parsed.getElementById("root")?.outerHTML ?? "";
  window.history.replaceState(null, "", path);

  return html;
}

/** What React reports about hydration while the entry runs. */
function collectHydrationErrors(): string[] {
  const reported: string[] = [];
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const message = args.map(String).join(" ");
    if (/hydrat/i.test(message)) reported.push(message);
  });
  const listener = (event: ErrorEvent) => {
    event.preventDefault();
    reported.push(String(event.error?.message ?? event.message));
  };
  window.addEventListener("error", listener);
  removeListeners.push(() => window.removeEventListener("error", listener));

  return reported;
}

const removeListeners: Array<() => void> = [];

/** Run the browser entry against the prepared document, as a fresh module. */
async function runEntry(): Promise<void> {
  vi.resetModules();
  await act(async () => {
    await import("./entry.js");
  });
}

describe("the browser entry over the server's page", () => {
  afterEach(() => {
    for (const remove of removeListeners.splice(0)) remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, INITIAL_DATA_KEY);
    document.body.innerHTML = "";
    window.history.replaceState(null, "", "/");
  });

  it("hydrates the playground from the server's answers and fetches nothing", async () => {
    vi.stubGlobal("fetch", graphAnswering(componentProbeAnswer));
    const html = await loadServerPage("/playground");
    expect(html).toContain("Button");
    const browserFetch = vi.fn();
    vi.stubGlobal("fetch", browserFetch);
    const reported = collectHydrationErrors();

    await runEntry();

    expect(reported.join("\n").slice(-1500)).toBe("");
    expect(screen.getByRole("article", { name: "Button" })).toBeInTheDocument();
    expect(browserFetch).not.toHaveBeenCalled();
  });

  it("renders a partial answer as loading, without its text, and fetches it in the browser", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      graphAnswering({
        data: { component: null },
        errors: [{ message: "SECRET_UPSTREAM_ERROR at /srv/graph.ts" }],
      }),
    );
    const html = await loadServerPage("/playground");

    expect(html).toContain("Loading the graph…");
    expect(html).not.toContain("SECRET_UPSTREAM_ERROR");
    expect(html).not.toContain("/srv/");

    const browserFetch = graphAnswering(componentProbeAnswer);
    vi.stubGlobal("fetch", browserFetch);
    const reported = collectHydrationErrors();

    await runEntry();

    expect(reported.join("\n").slice(-1500)).toBe("");
    await waitFor(() => {
      expect(
        screen.getByRole("article", { name: "Button" }),
      ).toBeInTheDocument();
    });
    expect(browserFetch).toHaveBeenCalledTimes(1);
  });

  it("leaves the server's not-found page alone at an address that does not decode", async () => {
    const html = await loadServerPage("/components/%ZZ");
    expect(html).toContain("Bad request");
    const browserFetch = vi.fn();
    vi.stubGlobal("fetch", browserFetch);
    const reported = collectHydrationErrors();

    await runEntry();

    expect(reported.join("\n").slice(-1500)).toBe("");
    expect(
      screen.getByRole("heading", { name: "Bad request" }),
    ).toBeInTheDocument();
    expect(browserFetch).not.toHaveBeenCalled();
  });
});
