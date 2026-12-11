import { readMarkdown } from "@canonical/markdown-core";
import {
  createRandom,
  FUZZ_TAGS,
  featureDocuments,
  generateNesting,
  hostileDocuments,
  hostileTrees,
} from "@canonical/markdown-core/testing";
import { evaluateSync } from "@mdx-js/mdx";
import { act, type ReactElement, useState } from "react";
import * as runtime from "react/jsx-runtime";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { corpusComponents } from "../../../testing/corpusComponents.js";
import { defaultComponents, Markdown, MarkdownTree } from "../../index.js";
import { MDX_PLUGINS } from "../../lib/createMdxVitePreset/constants.js";
import type { MarkdownComponents, MarkdownTagProps } from "../../lib/types.js";

/** An interactive tag: a button that counts its clicks. */
function Counter({ label }: MarkdownTagProps): ReactElement {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      {String(label)}: {count}
    </button>
  );
}

const components: MarkdownComponents = {
  ...defaultComponents,
  ...corpusComponents,
  Counter,
};

const TEXT = `# Counting

A paragraph with a [link](https://example.com) and a footnote.[^1]

> [!NOTE]
> An admonition.

| a | b |
| - | - |
| 1 | 2 |

<Counter label="Clicks" />

[^1]: The note.
`;

/**
 * Render an element on the server inside an `<article>`, put the HTML in the
 * page, and hydrate it, collecting the errors React recovers from by
 * discarding server HTML. The wrapper matters: React does not report extra
 * server nodes directly under the root container, so a mismatch there would
 * go unnoticed.
 */
async function serverThenHydrate(
  element: ReactElement,
  browserElement: ReactElement = element,
) {
  const container = document.createElement("div");
  container.innerHTML = renderToString(<article>{element}</article>);
  document.body.append(container);
  const recoverable: unknown[] = [];
  await act(async () => {
    hydrateRoot(container, <article>{browserElement}</article>, {
      onRecoverableError: (error) => recoverable.push(error),
    });
  });
  return { container, recoverable };
}

/** Compile a text as an MDX page with the Vite preset's plugins. */
function compileMdx(source: string) {
  return evaluateSync(source, { ...runtime, ...MDX_PLUGINS }).default;
}

/**
 * Attributes that change what the page around an element does: its style,
 * a frame's document, a form of the host page, custom elements, editing,
 * headers, pings and where a link opens.
 */
const HAZARDOUS_ATTRIBUTE =
  /^(style|srcdoc|form|formaction|formmethod|formtarget|formenctype|formnovalidate|is|contenteditable|http-equiv|ping|target|popover|autofocus|xml:base|xlink:href)$/i;

/** What in a live DOM could run code or leave the page. */
function findHazards(container: HTMLElement): string[] {
  const hazards: string[] = [];
  for (const element of container.querySelectorAll("*")) {
    if (
      /^(script|iframe|object|embed|style|form|svg|math)$/i.test(
        element.tagName,
      )
    ) {
      hazards.push(`<${element.tagName.toLowerCase()}>`);
    }
    for (const { name, value } of element.attributes) {
      if (/^on/i.test(name) || HAZARDOUS_ATTRIBUTE.test(name)) {
        hazards.push(`${name} on <${element.tagName.toLowerCase()}>`);
      }
      // A browser strips C0 controls and spaces before reading a URL.
      // biome-ignore lint/suspicious/noControlCharactersInRegex: those are the characters stripped
      const stripped = value.replace(/^[\u0000-\u0020]+|[\t\n\r]/g, "");
      if (/^(javascript|vbscript|data|blob|file):/i.test(stripped)) {
        hazards.push(`${name}="${value}"`);
      }
    }
  }
  return hazards;
}

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

afterEach(() => {
  document.body.innerHTML = "";
});

describe("server render, then hydration", () => {
  it.each([
    ["Markdown", () => <Markdown source={TEXT.replace(/<Counter.*\n/, "")} />],
    [
      "Markdown with tags",
      () => <Markdown source={TEXT} components={components} />,
    ],
    [
      "a tree read ahead of time",
      () => (
        <MarkdownTree
          tree={JSON.parse(
            JSON.stringify(readMarkdown(TEXT, { tags: ["Counter"] }).tree),
          )}
          components={components}
        />
      ),
    ],
    [
      "MDX",
      () => {
        const Page = compileMdx(TEXT);
        return <Page components={components as never} />;
      },
    ],
  ])("keeps the server's HTML for %s", async (_mode, build) => {
    const { container, recoverable } = await serverThenHydrate(build());

    expect(recoverable).toEqual([]);
    const button = container.querySelector("button");
    if (button !== null) {
      await act(async () => button.click());
      expect(button.textContent).toBe("Clicks: 1");
    } else {
      expect(container.querySelector("h1")?.id).toBe("user-content-counting");
    }
  });

  it("keeps the server's HTML for a link to a listed scheme", async () => {
    const { container, recoverable } = await serverThenHydrate(
      <Markdown source="Use a [Button](ds:Button)." linkSchemes={["ds"]} />,
    );

    expect(recoverable).toEqual([]);
    expect(container.querySelector("a")?.getAttribute("href")).toBe(
      "ds:Button",
    );
  });

  it.each([
    '[<A href="/x">in</A>](https://ok)',
    '<A href="/x"><A href="/y">nested</A></A>',
    "A line with <Box>a block</Box> in it.",
  ])(
    "keeps the server's HTML for tags of a declared kind: %s",
    async (source) => {
      /** A tag that draws a link. */
      const A = ({ href, children }: MarkdownTagProps) => (
        <a href={String(href)}>{children}</a>
      );
      /** A tag that draws a block. */
      const Box = ({ children }: MarkdownTagProps) => <div>{children}</div>;
      const { recoverable, reported } = await hydrateReporting(
        <Markdown
          source={source}
          components={{ ...defaultComponents, A, Box }}
          tagKinds={{ A: "interactive", Box: "block" }}
        />,
      );

      expect(recoverable).toEqual([]);
      expect(reported).toEqual([]);
    },
  );

  it("keeps the server's HTML when onLimit records what it reports, as documented", async () => {
    const reported: string[] = [];
    const shared = { type: "text", value: "t" };
    const tree = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [shared, shared],
        },
      ],
    };
    const { recoverable, reported: logged } = await hydrateReporting(
      <MarkdownTree
        tree={tree as never}
        onLimit={(limit) => reported.push(limit)}
      />,
    );

    expect(recoverable).toEqual([]);
    expect(logged).toEqual([]);
    expect(reported).toEqual(["sharedNode", "sharedNode"]);
  });

  it("notices when the browser's components differ from the server's", async () => {
    const { recoverable } = await serverThenHydrate(
      <Markdown source={TEXT} components={components} />,
      <Markdown source={TEXT} components={defaultComponents} />,
    );

    expect(recoverable).not.toEqual([]);
  });

  it.each(
    featureDocuments
      .filter((document) => document.errors === 0)
      .map((document) => [document.id, document]),
  )("keeps the server's HTML for feature %s", async (_id, document) => {
    const { recoverable } = await serverThenHydrate(
      <Markdown source={document.source} components={corpusComponents} />,
    );

    expect(recoverable).toEqual([]);
  });
});

/**
 * A tag component that spreads every prop onto an `<a>`: the pattern NOT to
 * follow, since it trusts the component with every attribute a text writes.
 * The package's own components name their props; this one proves the guard
 * holds even against a component that does not.
 */
function SpreadingLink({ node: _node, ...props }: MarkdownTagProps) {
  return <a {...(props as object)} />;
}

describe("attacks after hydration", () => {
  it.each(hostileDocuments.map((document) => [document.id, document]))(
    "leaves nothing that runs in the live DOM for %s",
    async (_id, document) => {
      for (const tags of [
        {},
        corpusComponents,
        { ...corpusComponents, Link: SpreadingLink, Callout: SpreadingLink },
      ]) {
        for (const sanitize of [true, false]) {
          const { container } = await serverThenHydrate(
            <Markdown
              source={document.source}
              components={{ ...defaultComponents, ...tags }}
              sanitize={sanitize}
            />,
          );

          expect(findHazards(container)).toEqual([]);
          container.remove();
        }
      }
    },
  );
});

describe("a name every object inherits", () => {
  /**
   * A button that spreads every prop, as the design system's Button does:
   * the pattern NOT to follow, kept to prove the guard against it.
   */
  function Button({ node: _node, ...props }: MarkdownTagProps) {
    return <button type="button" {...(props as object)} />;
  }
  const tree = JSON.parse(
    '{"type":"root","children":[{"type":"element","tagName":"p","properties":{"hasOwnProperty":"x"},"children":[{"type":"text","value":"kept"}]}]}',
  );
  const cases: readonly (readonly [string, () => ReactElement])[] = [
    [
      "a tag's attribute",
      () => (
        <Markdown
          source={'<Button hasOwnProperty="x">kept</Button>'}
          components={{ ...defaultComponents, Button }}
        />
      ),
    ],
    ["a stored tree's property", () => <MarkdownTree tree={tree} />],
  ];

  it.each(cases)(
    "cannot blank a client render with %s",
    async (_name, build) => {
      const container = document.createElement("div");
      document.body.append(container);
      const uncaught: unknown[] = [];
      await act(async () => {
        createRoot(container, {
          onUncaughtError: (error) => uncaught.push(error),
        }).render(build());
      });

      expect(uncaught).toEqual([]);
      expect(container.textContent).toBe("kept");
    },
  );

  it.each(cases)("cannot break hydration with %s", async (_name, build) => {
    const { container, recoverable } = await serverThenHydrate(build());

    expect(recoverable).toEqual([]);
    expect(container.textContent).toBe("kept");
  });
});

describe("stored trees after hydration", () => {
  it.each(hostileTrees.map((tree) => [tree.id, tree]))(
    "leaves nothing that runs in the live DOM for %s",
    async (_id, { tree }) => {
      for (const tags of [
        corpusComponents,
        { ...corpusComponents, Link: SpreadingLink, Callout: SpreadingLink },
      ]) {
        const { container } = await serverThenHydrate(
          <MarkdownTree
            tree={JSON.parse(JSON.stringify(tree))}
            components={{ ...defaultComponents, ...tags }}
          />,
        );

        expect(findHazards(container)).toEqual([]);
        container.remove();
      }
    },
  );
});

describe("tampered nesting", () => {
  /** An element of a stored tree. */
  const node = (tagName: string, ...children: unknown[]) => ({
    type: "element",
    tagName,
    properties: {},
    children,
  });
  const text = (value: string) => ({ type: "text", value });
  const trees: readonly (readonly [string, unknown])[] = [
    ["a paragraph in a paragraph", node("p", text("a"), node("p", text("b")))],
    ["a div in a paragraph", node("p", text("a"), node("div", text("b")))],
    ["a heading in a paragraph", node("p", node("h1", text("b")))],
    ["a link in a link", node("a", text("a"), node("a", text("b")))],
    ["a list item outside a list", node("p", node("li", text("b")))],
    ["a row outside a table", node("tr", node("td", text("b")))],
    [
      "text directly in a table",
      node(
        "table",
        text("x"),
        node("tbody", node("tr", node("td", text("c")))),
      ),
    ],
    [
      "a cell in a list",
      node("ul", node("li", text("a")), node("td", text("b"))),
    ],
    [
      "a block tag in a list",
      node("ul", node("Callout", node("li", text("b")))),
    ],
    ["a list in a paragraph", node("p", node("ul", node("li", text("b"))))],
    ["a paragraph in code", node("pre", node("code", node("p", text("b"))))],
    [
      "a link below a link, through emphasis",
      node("p", node("a", node("em", node("a", text("b"))))),
    ],
    [
      "a link below a link, through a superscript",
      node("p", node("a", text("a"), node("sup", node("a", text("1"))))),
    ],
    [
      "a link below a link, through a tag",
      node("p", node("a", node("Icon", node("a", text("b"))))),
    ],
    [
      "a checkbox below a link",
      node(
        "p",
        node(
          "a",
          node("strong", {
            type: "element",
            tagName: "input",
            properties: { type: "checkbox", disabled: true },
            children: [],
          }),
          text("b"),
        ),
      ),
    ],
    [
      "a list below a paragraph, through a tag",
      node("p", node("Icon", node("ul", node("li", text("b"))))),
    ],
    [
      "a heading below a heading, through emphasis",
      node("h1", node("em", node("h2", text("b")))),
    ],
    [
      "a list item below a list, through emphasis",
      node("ul", node("li", node("em", node("li", text("b"))))),
    ],
    [
      "a table below a cell",
      node(
        "table",
        node(
          "tbody",
          node(
            "tr",
            node(
              "td",
              node("table", node("tbody", node("tr", node("td", text("b"))))),
            ),
          ),
        ),
      ),
    ],
  ];

  it.each(trees)("hydrates %s", async (_name, element) => {
    const { container, recoverable, reported } = await hydrateReporting(
      <MarkdownTree
        tree={{ type: "root", children: [element] } as never}
        components={{ ...defaultComponents, ...corpusComponents }}
      />,
    );

    expect(recoverable).toEqual([]);
    expect(reported).toEqual([]);
    expect(container.textContent).not.toBe("");
  });

  /** A tag drawn as what it holds, as the guard assumes of every tag. */
  function Transparent({ children }: MarkdownTagProps) {
    return <>{children}</>;
  }

  it("hydrates every random nesting the guard lets through, as the server drew it", async () => {
    const random = createRandom(11);
    const tags = Object.fromEntries(
      FUZZ_TAGS.map((name) => [name, Transparent]),
    );
    for (let run = 0; run < 300; run += 1) {
      const tree = generateNesting(random);
      const { container, recoverable, reported } = await hydrateReporting(
        <MarkdownTree
          tree={tree as never}
          components={{ ...defaultComponents, ...tags }}
        />,
      );

      expect(recoverable, JSON.stringify(tree)).toEqual([]);
      expect(reported, JSON.stringify(tree)).toEqual([]);
      container.remove();
    }
  }, 120_000);
});

/**
 * Hydrate as `serverThenHydrate` does, also collecting what React reports
 * on the console while it hydrates: a nesting a browser would change.
 */
async function hydrateReporting(element: ReactElement) {
  const reported: string[] = [];
  const spy = vi
    .spyOn(console, "error")
    .mockImplementation((...args: unknown[]) => {
      reported.push(args.map(String).join(" ").slice(0, 200));
    });
  try {
    return { ...(await serverThenHydrate(element)), reported };
  } finally {
    spy.mockRestore();
  }
}
