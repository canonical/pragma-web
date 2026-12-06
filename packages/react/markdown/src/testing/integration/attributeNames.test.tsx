import {
  createRandom,
  generateText,
  generateTree,
  type Random,
} from "@canonical/markdown-core/testing";
import { act, createElement, type ReactElement } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultComponents, Markdown, MarkdownTree } from "../../index.js";
import type { MarkdownComponents, MarkdownTagProps } from "../../lib/types.js";

const RUNS = 120;

/**
 * A tag component that spreads every prop onto an element of its own: the
 * pattern NOT to follow, used here so nothing between the guard and the DOM
 * filters what the guard lets through.
 */
function spreadOnto(tagName: string) {
  return function Spreading({ node: _node, ...props }: MarkdownTagProps) {
    return createElement(tagName, props);
  };
}

const components: MarkdownComponents = {
  ...defaultComponents,
  A: spreadOnto("a"),
  Button: spreadOnto("button"),
  // A void element takes no children, so this one leaves them out.
  Input: ({ node: _node, children: _children, ...props }: MarkdownTagProps) =>
    createElement("input", props),
  // Tags appear inside paragraphs, so this one renders phrasing content.
  Callout: ({ children }: MarkdownTagProps) => <em>{children}</em>,
};

/**
 * Draw an element on the server, in a fresh client root, and by hydrating
 * the server's HTML, and return every error that was thrown or reported as
 * uncaught.
 */
async function drawEveryWay(element: ReactElement): Promise<unknown[]> {
  const errors: unknown[] = [];
  const onUncaughtError = (error: unknown) => errors.push(error);
  try {
    const html = renderToString(<article>{element}</article>);
    const client = document.createElement("div");
    const hydrated = document.createElement("div");
    hydrated.innerHTML = html;
    document.body.append(client, hydrated);
    await act(async () => {
      createRoot(client, { onUncaughtError }).render(
        <article>{element}</article>,
      );
      hydrateRoot(hydrated, <article>{element}</article>, {
        onUncaughtError,
        onRecoverableError: onUncaughtError,
      });
    });
  } catch (error) {
    errors.push(error);
  }
  return errors;
}

/** Run a number of seeded cases, collecting the ones that throw. */
async function findThrowing(
  seed: number,
  build: (random: Random) => readonly [string, ReactElement],
): Promise<string[]> {
  const random = createRandom(seed);
  const throwing: string[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    const [label, element] = build(random);
    const errors = await drawEveryWay(element);
    if (errors.length > 0) {
      throwing.push(`${label}: ${String(errors[0]).slice(0, 120)}`);
    }
    document.body.innerHTML = "";
  }
  return throwing;
}

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

beforeEach(() => {
  // React warns about every unknown prop; the warnings are not under test.
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("attribute names from a hazardous pool", () => {
  it.each([true, false])(
    "never make drawing a text throw (sanitize: %s)",
    async (sanitize) => {
      const throwing = await findThrowing(sanitize ? 11 : 12, (random) => {
        const source = generateText(random);
        return [
          source,
          <Markdown
            key={source}
            source={source}
            components={components}
            sanitize={sanitize}
          />,
        ];
      });

      expect(throwing).toEqual([]);
    },
    60_000,
  );

  it("never make drawing a stored JSON tree throw", async () => {
    const throwing = await findThrowing(13, (random) => {
      const tree = generateTree(random);
      const label = JSON.stringify(tree);
      return [
        label,
        <MarkdownTree
          key={label}
          tree={tree as never}
          components={components}
        />,
      ];
    });

    expect(throwing).toEqual([]);
  }, 60_000);
});
