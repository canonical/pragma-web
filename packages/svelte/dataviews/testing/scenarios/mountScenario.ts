import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  createPageDriver,
  installLayoutStandIn,
  installResizeObserverStandIn,
  type ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import { flushSync, hydrate, mount, unmount } from "svelte";
import { vi } from "vitest";
import { FRAME_MS, SERVER_PAGE_FILE, SERVER_PAGE_FOLDER } from "./constants.js";
import Page from "./Page.svelte";
import readDrawing from "./readDrawing.js";
import type { ScenarioSetup } from "./types.js";

/** The page compiled for a server, which `buildServerPage` wrote. */
const loadRenderPage = async (): Promise<(setup: ScenarioSetup) => string> => {
  const built = pathToFileURL(
    path.resolve(SERVER_PAGE_FOLDER, SERVER_PAGE_FILE),
  ).href;
  const module: { readonly default: (setup: ScenarioSetup) => string } =
    await import(/* @vite-ignore */ built);
  return module.default;
};

/** A first drawing in a browser, before any effect ran, then thrown away. */
const drawAfresh = (setup: ScenarioSetup): string => {
  const target = document.createElement("div");
  const page = mount(Page, { target, props: setup });
  const drawing = readDrawing(target);
  unmount(page);
  return drawing;
};

/**
 * Mount a scenario's page in Svelte, from a server's markup where no script
 * has run yet.
 *
 * @param setup - The page a scenario asks for.
 * @returns The driver a scenario reaches the page through.
 * @throws Where a part refuses its provider, and from `hydrate` where the
 * page the scripts draw differs from the server's.
 * @note Impure: mounts into the document, and stands in for the platform's
 * `ResizeObserver` and its layout until the driver is disposed.
 */
export default async function mountScenario(
  setup: ScenarioSetup,
): Promise<ScenarioDriver> {
  const observer = installResizeObserverStandIn();
  const removeLayout = installLayoutStandIn();
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount> | null = null;
  const dispose = (): void => {
    if (page !== null) unmount(page);
    flushSync();
    container.remove();
    observer.uninstall();
    removeLayout();
  };
  try {
    if (setup.scripts) {
      page = mount(Page, { target: container, props: setup });
      flushSync();
    } else {
      container.innerHTML = (await loadRenderPage())(setup);
    }
  } catch (error) {
    dispose();
    throw error;
  }
  return createPageDriver({
    container,
    flush: (work) => {
      work();
      flushSync();
    },
    advance: async () => {
      await vi.advanceTimersByTimeAsync(FRAME_MS);
      flushSync();
    },
    hydrate: () => {
      // Svelte keeps a server's attribute where its own would differ, and
      // says nothing: the server's page is compared with a fresh first
      // drawing, and with what hydration made of it before any effect ran.
      const served = readDrawing(container);
      const afresh = drawAfresh(setup);
      const said: string[] = [];
      const hear = (...words: unknown[]): void => {
        said.push(words.map(String).join(" "));
      };
      const warnings = vi.spyOn(console, "warn").mockImplementation(hear);
      const errors = vi.spyOn(console, "error").mockImplementation(hear);
      try {
        page = hydrate(Page, { target: container, props: setup });
      } finally {
        warnings.mockRestore();
        errors.mockRestore();
      }
      const hydrated = readDrawing(container);
      flushSync();
      if (said.length > 0) {
        throw new Error(`hydration was not clean:\n${said.join("\n")}`);
      }
      if (afresh !== served) {
        throw new Error(
          `a first drawing differs from the server's page:\n${served}\n---\n${afresh}`,
        );
      }
      if (hydrated !== served) {
        throw new Error(
          `hydration drew another page than the server's:\n${served}\n---\n${hydrated}`,
        );
      }
    },
    resize: (width) => {
      for (const element of container.querySelectorAll("*")) {
        observer.resize(element, width);
      }
      flushSync();
    },
    dispose,
  });
}
