import { flushSync, hydrate, mount, unmount } from "svelte";
import { afterEach, describe, expect, inject, it } from "vitest";
import findHazards from "../findHazards.js";
import Fixture from "../Hydration.fixtures.svelte";
import {
  featureCases,
  fuzzCases,
  generatedIdCase,
  hostileCases,
  hostileTreeCases,
  hydrationCases,
  inheritedNameCases,
  modeCases,
  nestingCases,
  tagKindCases,
} from "../hydrationCases.js";
import { isSameMarkup } from "../normalizeMarkup.js";
import type { HydrationFixtureProps } from "../types.js";

const serverMarkup = inject("serverMarkup");
const serverErrors = inject("serverErrors");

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
  // In the browser Svelte sets a checkbox's `checked` as the DOM property,
  // where the server writes the attribute: write the state back as the
  // attribute so the two pages compare.
  for (const input of container.querySelectorAll("input")) {
    input.toggleAttribute("checked", input.checked);
  }
  return container.innerHTML;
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
      isSameMarkup(container.innerHTML, drawInBrowser(props)),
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

  it("keeps the server's elements and ids with an id prefix from $props.id()", () => {
    const name = "an id prefix from $props.id()";
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = serverMarkup[name] as string;
    const before = elementsOf(container);
    const ids = before.map((element) => element.id);
    apps.push(
      hydrate(Fixture, {
        target: container,
        props: generatedIdCase,
        recover: false,
      }),
    );
    flushSync();

    expect(elementsOf(container)).toEqual(before);
    expect(elementsOf(container).map((element) => element.id)).toEqual(ids);
    expect(container.querySelector("h1")?.id).toMatch(
      /^[A-Za-z][\w-]*-user-content-counting$/,
    );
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

describe("stored trees after hydration", () => {
  it.each(Object.keys(hostileTreeCases))(
    "leaves nothing that runs in the live DOM for %s",
    (name) => {
      const { container, kept } = serverThenHydrate(name);

      expect(kept).toBe(true);
      expect(findHazards(container)).toEqual([]);
    },
  );
});

describe("an element where HTML does not allow it", () => {
  it.each(Object.keys(nestingCases))("hydrates %s", (name) => {
    const { container, kept } = serverThenHydrate(name);

    expect(kept).toBe(true);
    expect(container.textContent).not.toBe("");
  });
});

describe("declared tag kinds", () => {
  it.each(Object.keys(tagKindCases))("hydrates %s", (name) => {
    const { container, kept } = serverThenHydrate(name);

    expect(kept).toBe(true);
    expect(container.querySelector("a a, p aside")).toBeNull();
  });
});

describe("a name every object inherits", () => {
  it.each(Object.keys(inheritedNameCases))(
    "cannot break hydration with %s",
    (name) => {
      const { container, kept } = serverThenHydrate(name);

      expect(kept).toBe(true);
      expect(container.textContent).toBe("kept");
    },
  );
});

/**
 * Hydrate one case, unmounting it afterwards, and say how it went: thrown,
 * kept, or lost (the server's elements replaced or the page different from a
 * browser-only one).
 */
function tryHydrating(name: string): "thrown" | "kept" | "lost" {
  try {
    return serverThenHydrate(name).kept ? "kept" : "lost";
  } catch {
    return "thrown";
  } finally {
    for (const app of apps.splice(0)) {
      unmount(app);
    }
    document.body.innerHTML = "";
  }
}

/** Whether a case's text or tree names a `srcSet` attribute. */
function namesSrcSet(name: string): boolean {
  return /srcSet/.test(JSON.stringify(hydrationCases[name]));
}

describe("seeded texts and trees", () => {
  const named = Object.keys(fuzzCases).filter((name) => name.endsWith(" fuzz"));
  const spreading = Object.keys(fuzzCases).filter((name) =>
    name.endsWith(" fuzz-spreading"),
  );

  it("make no server render throw", () => {
    expect(serverErrors).toEqual({});
  });

  it("hydrate cleanly with tag components that name their props", () => {
    expect(named.filter((name) => tryHydrating(name) !== "kept")).toEqual([]);
  }, 120_000);

  it("leave nothing that runs with tag components that spread every prop", () => {
    const hazardous = spreading.filter((name) => {
      try {
        const { container } = serverThenHydrate(name);
        return findHazards(container).length > 0;
      } catch {
        return false;
      } finally {
        for (const app of apps.splice(0)) {
          unmount(app);
        }
        document.body.innerHTML = "";
      }
    });

    expect(hazardous).toEqual([]);
  }, 120_000);

  // Svelte's hydration reads `element.srcset`, which only images have, for a
  // `srcset` attribute spread onto any element, and throws on the others:
  // another reason not to spread a text's attributes onto an element.
  it("throw in hydration with spreading components only on a srcSet", () => {
    const thrown = spreading.filter((name) => tryHydrating(name) === "thrown");

    expect(thrown.filter((name) => !namesSrcSet(name))).toEqual([]);
  }, 120_000);
});
