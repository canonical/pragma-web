import {
  attachMarkup,
  createPageDriver,
  installLayoutStandIn,
  installResizeObserverStandIn,
  type ScenarioDriver,
} from "@canonical/dataviews-core/testing";
import { hydrate } from "@lit-labs/ssr-client";
import { nothing, render } from "lit";
import { vi } from "vitest";
import flushUpdates from "./flushUpdates.js";
import readMarkup from "./readMarkup.js";
import renderOnServer from "./renderOnServer.js";
import renderPage, { type PageSetup } from "./renderPage.js";

/** The time the announcer joins words for, and the longest wait of a part. */
const MOMENT_MS = 100;

/** The attribute that keeps a Lit element from starting over a server's page. */
const HELD = "defer-hydration";

/** An element of the binding, as far as the page starts and compares it. */
type Drawing = HTMLElement & {
  readonly isUpdatePending: boolean;
  readonly performUpdate: () => void;
  render?: () => unknown;
};

/** Every element under a root that waits for scripts, the nested ones too. */
const listHeld = (root: ParentNode): Drawing[] =>
  [...root.querySelectorAll<Drawing>("*")].flatMap((element) => [
    ...(element.hasAttribute(HELD) ? [element] : []),
    ...(element.shadowRoot === null ? [] : listHeld(element.shadowRoot)),
  ]);

/**
 * Put a server's markup in the document for one test, each element of the
 * binding, and of its documentation, held until the scripts start over it.
 *
 * @param markup - What the server sent for the page.
 * @returns What holds the page.
 * @note Impure: adds to the document, and removes it as the test ends.
 */
export const attachServerPage = (markup: string): HTMLElement =>
  // The elements are defined already: held, none starts by itself. The
  // package's own are `ds-`, the documentation's `docs-`.
  attachMarkup(markup.replaceAll(/<(?:ds|docs)-[\w-]+/g, `$& ${HELD}`));

/**
 * Start the scripts over a server's page, and compare. Lit does not report
 * every difference: an attribute the browser would draw otherwise is left as
 * the server wrote it, in silence. So what each element draws first is drawn
 * once more, afresh, and spelled beside the server's markup.
 *
 * A cell that returns a node cannot be compared this way: a node is in one
 * place only.
 *
 * @param container - What holds the server's page.
 * @param template - The page's own template, the one the server rendered:
 * it hands each element its properties.
 * @throws Where a first drawing differs from the server's, in an attribute too.
 */
export const startScripts = (
  container: HTMLElement,
  template: unknown,
): void => {
  const held = listHeld(container);
  // Each element is compared by itself: one drawn inside another's shadow
  // root is no part of what that other draws.
  const isHeld = (element: Element): boolean =>
    held.includes(element as Drawing);
  const sent = new Map(
    held.map((element) => [
      element,
      readMarkup(element.shadowRoot ?? element, isHeld),
    ]),
  );
  const drawn = new Map<Drawing, string>();
  for (const element of held) {
    const draw = element.render;
    element.render = function renderOnce(this: Drawing): unknown {
      const value = draw?.call(this);
      if (!drawn.has(element)) {
        // Now, before anything is observed: a template draws its lists as
        // it is rendered, from what its machines say then. Never connected,
        // so what a drawing would subscribe to is left alone.
        const fresh = document.createElement("div");
        render(value, fresh, { isConnected: false });
        drawn.set(element, readMarkup(fresh));
      }
      return value;
    };
  }
  hydrate(template, container);
  for (const element of held) {
    element.removeAttribute(HELD);
  }
  // Each takes over the server's markup, before any draws again.
  for (const element of held) {
    if (element.isUpdatePending) {
      element.performUpdate();
    }
  }
  const differences = held.flatMap((element) => {
    Reflect.deleteProperty(element, "render");
    const fresh = drawn.get(element);
    return fresh === undefined || fresh === sent.get(element)
      ? []
      : [
          `<${element.localName}> draws another page than the server sent:\n${sent.get(element)}\n--- but ---\n${fresh}`,
        ];
  });
  if (differences.length > 0) {
    throw new Error(differences.join("\n\n"));
  }
  flushUpdates(container);
};

/**
 * Mount the page a shared scenario asks for, in Lit: drawn by scripts, or a
 * server's markup with each element's declarative shadow root, which
 * `hydrate` then starts the scripts over.
 *
 * @param setup - The page a scenario asks for.
 * @returns The driver the scenario reaches the page through.
 * @throws Where the binding refuses the page: a provider it does not take, or
 * a table it cannot draw.
 * @note Impure: mounts into the document, and stands in for the platform's
 * `ResizeObserver` and its layout until the driver is disposed.
 */
export default function mountScenario(setup: PageSetup): ScenarioDriver {
  const observer = installResizeObserverStandIn();
  const removeLayout = installLayoutStandIn();
  let container: HTMLElement | undefined;
  const dispose = (): void => {
    if (container !== undefined) {
      if (setup.scripts) {
        render(nothing, container);
      }
      container.remove();
    }
    observer.uninstall();
    removeLayout();
  };
  const mount = (): HTMLElement => {
    if (!setup.scripts) {
      return attachServerPage(renderOnServer("scenario", setup));
    }
    const page = document.createElement("div");
    container = page;
    document.body.append(page);
    render(renderPage(setup), page);
    flushUpdates(page);
    return page;
  };
  try {
    container = mount();
  } catch (error) {
    dispose();
    throw error;
  }
  const page = container;
  const flush = (work: () => unknown): void => {
    work();
    flushUpdates(page);
  };
  return createPageDriver({
    container: page,
    flush,
    advance: async () => {
      await vi.advanceTimersByTimeAsync(MOMENT_MS);
      flushUpdates(page);
    },
    hydrate: () => startScripts(page, renderPage(setup)),
    resize: (width) => {
      flush(() => {
        const resizeAll = (root: ParentNode): void => {
          for (const element of root.querySelectorAll("*")) {
            observer.resize(element, width);
            if (element.shadowRoot !== null) {
              resizeAll(element.shadowRoot);
            }
          }
        };
        resizeAll(page);
      });
    },
    dispose,
  });
}
