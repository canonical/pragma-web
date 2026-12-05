import { readFileSync } from "node:fs";
import { INITIAL_DATA_KEY } from "@canonical/react-ssr/renderer/constants";
import { act, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import renderPage from "../server/renderPage.js";
import { installMatchMedia } from "../testing/browserStubs.js";
import type { InitialData } from "../types.js";
import hydrateApp from "./hydrateApp.js";
import readInitialData from "./readInitialData.js";

const htmlShell = readFileSync("index.html", "utf-8");

/**
 * Render `path` with the real server step and load the result into the
 * test's document, as a browser receives it: `#root` from the server's HTML,
 * and the embedded initial data on `window`.
 */
async function loadServerPage(path: string): Promise<Element> {
  // Components tell the server from the browser by `document`; hide it while
  // the server renders, so the HTML is the server's.
  vi.stubGlobal("document", undefined);
  const html = await renderPage(
    new Request(`http://localhost${path}`),
    htmlShell,
  ).then((response) => response.text());
  vi.unstubAllGlobals();

  const page = new DOMParser().parseFromString(html, "text/html");
  const root = page.getElementById("root") as Element;
  const embedded = html.match(
    new RegExp(
      `window\\.${INITIAL_DATA_KEY}\\s*=\\s*(\\{.*?\\});?\\s*</script>`,
    ),
  )?.[1];

  expect(embedded, "the page embeds its initial data").toBeTruthy();
  (window as unknown as Record<string, unknown>)[INITIAL_DATA_KEY] = JSON.parse(
    embedded as string,
  ) as InitialData;
  document.body.innerHTML = root.outerHTML;
  window.history.replaceState(null, "", path);

  return document.getElementById("root") as Element;
}

/**
 * Collect what React reports while hydrating. A mismatched text or element
 * is a recoverable error, which React hands to the window's `reportError`,
 * dispatched as an `error` event (handled here, to keep it out of the run's
 * output); a mismatched attribute is only logged with `console.error`.
 * Only what is about hydration is kept: rendering the server's HTML in the
 * same process makes React warn about two renderers sharing a context.
 */
function collectReportedErrors(): string[] {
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

describe("hydrateApp", () => {
  beforeAll(() => {
    installMatchMedia();
  });

  afterEach(() => {
    for (const remove of removeListeners.splice(0)) remove();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
    delete (window as unknown as Record<string, unknown>)[INITIAL_DATA_KEY];
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("hydrates the server's catalog page without a mismatch", async () => {
    const container = await loadServerPage("/catalog");
    const reported = collectReportedErrors();

    expect(container.textContent).toContain("Vanguard Workstation");

    const root = await act(async () =>
      hydrateApp(container, readInitialData(window)),
    );

    expect(reported).toEqual([]);
    // Read from the server's records: the list is there with no loading pass.
    expect(
      screen.getByRole("article", { name: "Vanguard Workstation" }),
    ).toBeInTheDocument();
    act(() => root.unmount());
  });

  it("reports a mismatch when the server's HTML differs from the client render", async () => {
    const container = await loadServerPage("/catalog");
    const reported = collectReportedErrors();
    const heading = container.querySelector("h1") as Element;
    heading.textContent = `${heading.textContent} (changed)`;

    const root = await act(async () =>
      hydrateApp(container, readInitialData(window)),
    );

    expect(reported).toContainEqual(
      expect.stringContaining("Hydration failed"),
    );
    act(() => root.unmount());
  });
});
