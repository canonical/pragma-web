import "@lit-labs/ssr-client/lit-element-hydrate-support.js";
import {
  installResizeObserverStandIn,
  type ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import { hydrate } from "@lit-labs/ssr-client";
import { render } from "lit";
import { vi } from "vitest";
import createPageDriver from "../../../../../../feat-dataviews-example-records/packages/react/dataviews/testing/scenarios/createPageDriver.js";
import renderOnServer from "./renderOnServer.js";
import flushUpdates, { listDeep } from "./flushUpdates.js";
import renderParts, { type Setup } from "./renderParts.js";

/** As long as the longest of the core's own delays between two draws. */
const FRAME_MS = 100;

const HELD = "defer-hydration";

/** Attach each declarative shadow root in a tree, and those inside it. */
const attachRoots = (tree: ParentNode): void => {
  for (const template of tree.querySelectorAll("template")) {
    const root = template.parentElement?.attachShadow({ mode: "open" });
    root?.append(template.content);
    template.remove();
    if (root !== undefined) {
      attachRoots(root);
    }
  }
};

/** What a page draws, without the marks and the state only scripts read. */
const readMarkup = (root: ParentNode): string =>
  [...root.children]
    .map((element) => {
      const copy = element.cloneNode(false) as Element;
      copy.removeAttribute(HELD);
      const own = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join("");
      return `${copy.outerHTML}${own}${readMarkup(element.shadowRoot ?? element)}`;
    })
    .join("\n");

/** Mount a scenario's page in Lit. */
export default function mountScenario(setup: Setup): ScenarioDriver {
  const observer = installResizeObserverStandIn();
  const container = document.createElement("div");
  document.body.append(container);
  const flush = (work: () => unknown): void => {
    work();
    flushUpdates(container);
  };
  const dispose = (): void => {
    container.remove();
    observer.uninstall();
  };
  try {
    if (setup.scripts) {
      flush(() => render(renderParts(setup), container));
    } else {
      // The elements are defined already: held back, none of them starts.
      container.innerHTML = renderOnServer(setup).replaceAll(
        /<ds-[\w-]+/g,
        `$& ${HELD}`,
      );
      attachRoots(container);
    }
  } catch (error) {
    dispose();
    throw error;
  }
  return createPageDriver({
    container,
    flush,
    advance: async () => {
      await vi.advanceTimersByTimeAsync(FRAME_MS);
      flushUpdates(container);
    },
    hydrate: () => {
      const said = vi.spyOn(console, "warn");
      const before = readMarkup(container);
      hydrate(renderParts(setup), container);
      const held = [...container.querySelectorAll(`[${HELD}]`)];
      // Each hydrates alone, over the server's markup, before it draws again.
      for (const element of held) {
        element.removeAttribute(HELD);
      }
      const drawn: string[] = [];
      for (const element of held) {
        (element as unknown as { performUpdate(): void }).performUpdate();
      }
      drawn.push(readMarkup(container));
      const warnings = said.mock.calls.map(String);
      said.mockRestore();
      if (warnings.length > 0 || drawn[0] !== before) {
        throw new Error(
          `hydration drew another page: ${warnings.join()}\n${before}\n---\n${drawn[0]}`,
        );
      }
      flushUpdates(container);
    },
    resize: (width) => {
      flush(() => {
        for (const element of listDeep(container)) {
          observer.resize(element, width);
        }
      });
    },
    dispose,
  });
}
