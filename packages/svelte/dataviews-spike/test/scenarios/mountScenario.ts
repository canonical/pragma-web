import type {
  installResizeObserverStandIn,
  Scenario,
  ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import { flushSync, hydrate, mount, unmount } from "svelte";
import { vi } from "vitest";
import createPageDriver from "../../../../../../feat-dataviews-example-records/packages/react/dataviews/testing/scenarios/createPageDriver.js";
// Built by globalSetup: the same page, compiled for a server.
// @ts-expect-error: built without types
import renderPage from "../../.scenarios/server.js";
import Page from "./Page.svelte";

/** As long as the longest of the core's own delays between two draws. */
const FRAME_MS = 100;

/** What a page draws, without the marks only Svelte reads. */
const readMarkup = (root: Element): string =>
  root.innerHTML.replaceAll(/<!--.*?-->/g, "");

/** Mount a scenario's page in Svelte. */
export default function createMount(
  observer: ReturnType<typeof installResizeObserverStandIn>,
): Parameters<Scenario["run"]>[0] {
  return (setup): ScenarioDriver => {
    const container = document.createElement("div");
    document.body.append(container);
    let page: Record<string, unknown> | null = null;
    const flush = (work: () => unknown): void => {
      work();
      flushSync();
    };
    const dispose = (): void => {
      if (page !== null) unmount(page);
      flushSync();
      container.remove();
    };
    const options = { target: container, props: setup };
    try {
      if (setup.scripts) {
        flush(() => {
          page = mount(Page, options);
        });
      } else container.innerHTML = renderPage(setup);
    } catch (error) {
      dispose();
      throw error;
    }
    return createPageDriver({
      container,
      flush,
      advance: async () => {
        await vi.advanceTimersByTimeAsync(FRAME_MS);
        flushSync();
      },
      hydrate: () => {
        const said = vi.spyOn(console, "warn");
        const before = readMarkup(container);
        page = hydrate(Page, options);
        // Before any effect ran: what hydration itself drew.
        const drawn = readMarkup(container);
        flushSync();
        const warnings = said.mock.calls.map(String);
        said.mockRestore();
        if (warnings.length > 0 || drawn !== before) {
          throw new Error(
            `hydration drew another page: ${warnings.join()}\n${before}\n---\n${drawn}`,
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
  };
}
