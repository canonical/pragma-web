import { flushSync, hydrate, mount, unmount } from "svelte";
import { afterEach, describe, expect, inject, it } from "vitest";
import findHazards from "../findHazards.js";
import Fixture from "../Hydration.fixtures.svelte";
import {
  featureCases,
  hostileCases,
  hydrationCases,
  modeCases,
} from "../hydrationCases.js";
import normalizeMarkup from "../normalizeMarkup.js";
import type { HydrationFixtureProps } from "../types.js";

const serverMarkup = inject("serverMarkup");

/** Every element under a container, in document order. */
function elementsOf(container: Element): Element[] {
  return [...container.querySelectorAll("*")];
}

const apps: Record<string, unknown>[] = [];

/** Draw a case in the browser alone, as a page with no server would. */
function drawInBrowser(props: HydrationFixtureProps): string {
  const container = document.createElement("div");
  apps.push(mount(Fixture, { target: container, props }));
  flushSync();
  return normalizeMarkup(container.innerHTML);
}

/**
 * Put a case's server markup in the page and hydrate it with the browser's
 * components, refusing to recover from a mismatch, so Svelte throws rather
 * than discarding the server's markup. The server's markup is kept when the
 * page holds the very elements the server drew, and they make the page the
 * browser would draw alone: Svelte repairs some differences in place, such as
 * a list longer on the server, by removing elements rather than throwing.
 */
function serverThenHydrate(
  name: string,
  props: HydrationFixtureProps = hydrationCases[name] as HydrationFixtureProps,
) {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = serverMarkup[name] as string;
  const before = elementsOf(container);
  apps.push(hydrate(Fixture, { target: container, props, recover: false }));
  flushSync();
  const after = elementsOf(container);
  return {
    container,
    kept:
      after.length === before.length &&
      after.every((element, index) => element === before[index]) &&
      normalizeMarkup(container.innerHTML) === drawInBrowser(props),
  };
}

afterEach(() => {
  for (const app of apps.splice(0)) {
    unmount(app);
  }
  document.body.innerHTML = "";
});

describe("server render, then hydration", () => {
  it.each(Object.keys(modeCases))("keeps the server's HTML for %s", (name) => {
    const { container, kept } = serverThenHydrate(name);

    expect(kept).toBe(true);
    const button = container.querySelector("button");
    if (button === null) {
      expect(container.querySelector("h1")?.id).toBe("user-content-counting");
      return;
    }
    expect(button.textContent).toBe("Clicks: 0");
    button.click();
    flushSync();
    expect(button.textContent).toBe("Clicks: 1");
  });

  it("notices when the browser's components differ from the server's", () => {
    const props = modeCases["Markdown with tags"] as HydrationFixtureProps;
    let kept: boolean;
    try {
      ({ kept } = serverThenHydrate("Markdown with tags", {
        ...props,
        tags: "none",
      }));
    } catch {
      kept = false;
    }

    expect(kept).toBe(false);
  });

  it.each(Object.keys(featureCases))(
    "keeps the server's HTML for feature %s",
    (name) => {
      const { kept } = serverThenHydrate(name);

      expect(kept).toBe(true);
    },
  );
});

describe("attacks after hydration", () => {
  it.each(Object.keys(hostileCases))(
    "leaves nothing that runs in the live DOM for %s",
    (name) => {
      const { container, kept } = serverThenHydrate(name);

      expect(kept).toBe(true);
      expect(findHazards(container)).toEqual([]);
    },
  );
});
