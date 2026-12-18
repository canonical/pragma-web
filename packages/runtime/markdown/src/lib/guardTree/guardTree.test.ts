import type { Root } from "hast";
import { describe, expect, it } from "vitest";
import readMarkdown from "../readMarkdown/readMarkdown.js";
import guardTree from "./guardTree.js";

/** A tree holding one paragraph with the given children. */
function paragraph(...children: unknown[]): Root {
  return {
    type: "root",
    children: [{ type: "element", tagName: "p", properties: {}, children }],
  } as Root;
}

/** The children of the paragraph of a guarded tree. */
function guardedChildren(
  tree: unknown,
  tagNames: Iterable<string> = [],
): unknown {
  const root = guardTree(tree, { tagNames });
  return (root.children[0] as { children: unknown }).children;
}

/** The elements an element of each tag sits in, in the reader's trees. */
const PARENTS: Readonly<Record<string, readonly string[]>> = {
  td: ["table", "tbody", "tr"],
  th: ["table", "tbody", "tr"],
  li: ["ul"],
  code: ["pre"],
};

/** The elements that sit at the top of a tree; the others sit in a `p`. */
const BLOCKS = new Set(["p", "h1", "h2", "ul", "ol", "blockquote", "table"]);

/**
 * Guard one element, placed where the reader would place it, and return
 * what the guard keeps of it.
 */
function guardPlaced(element: {
  readonly tagName: string;
  readonly [key: string]: unknown;
}): unknown {
  const parents =
    PARENTS[element.tagName] ?? (BLOCKS.has(element.tagName) ? [] : ["p"]);
  let tree: unknown = element;
  for (const tagName of [...parents].reverse()) {
    tree = { type: "element", tagName, properties: {}, children: [tree] };
  }
  let node: unknown = guardTree({ type: "root", children: [tree] }).children[0];
  for (const _parent of parents) {
    node = (node as { children: Root["children"] }).children[0];
  }
  return node;
}

describe("guardTree", () => {
  it("keeps an honest tree as it is, without positions", () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "a",
          properties: { href: "https://example.com" },
          children: [{ type: "text", value: "link" }],
          position: {
            start: { line: 1, column: 1 },
            end: { line: 1, column: 5 },
          },
        },
      ],
    };

    const { position: _position, ...element } = tree.children[0] as {
      position: unknown;
    };

    expect(guardTree(tree)).toEqual({ type: "root", children: [element] });
  });

  it("refuses a script element and an unknown tag, with what they hold", () => {
    expect(
      guardedChildren(
        paragraph(
          { type: "text", value: "a" },
          { type: "element", tagName: "script", properties: {}, children: [] },
          {
            type: "element",
            tagName: "my-widget",
            properties: {},
            children: [{ type: "text", value: "x" }],
          },
        ),
      ),
    ).toEqual([{ type: "text", value: "a" }]);
  });

  it("keeps a tag that is named in tagNames", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "mark",
          properties: {},
          children: [],
        }),
        ["mark"],
      ),
    ).toEqual([
      { type: "element", tagName: "mark", properties: {}, children: [] },
    ]);
  });

  it("takes the tags from a components map, without the entries that have no component", () => {
    const tree = paragraph(
      { type: "element", tagName: "Callout", properties: {}, children: [] },
      { type: "element", tagName: "Badge", properties: {}, children: [] },
    );

    expect(
      guardTree(tree, { tagNames: { Callout: () => null, Badge: undefined } })
        .children,
    ).toEqual([
      {
        type: "element",
        tagName: "p",
        properties: {},
        children: [
          { type: "element", tagName: "Callout", properties: {}, children: [] },
        ],
      },
    ]);
  });

  it("refuses event handlers, instructions and values that are not plain", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "a",
          properties: {
            onClick: "alert(1)",
            onerror: "alert(1)",
            dangerouslySetInnerHTML: { __html: "<img onerror=alert(1)>" },
            children: "smuggled",
            key: "k",
            ref: "r",
            style: { color: "red" },
            title: ["x", { y: 1 }],
            href: { __html: "x" },
            ariaLabel: "kept",
          },
          children: [],
        }),
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "a",
        properties: { ariaLabel: "kept" },
        children: [],
      },
    ]);
  });

  it.each([
    [
      "an editable overlay",
      "p",
      {
        className: ["modal", "is-open"],
        contentEditable: "true",
        popover: "auto",
        tabIndex: 1,
      },
    ],
    [
      "a link that leaves the frame, pings and downloads",
      "a",
      {
        target: "_top",
        ping: "https://evil.example/p",
        download: "x.exe",
        referrerPolicy: "unsafe-url",
      },
    ],
    ["attributes a script library acts on", "a", { dataHxGet: "/delete" }],
    ["a class a stylesheet acts on", "p", { className: ["admin-overlay"] }],
    ["a code class that is not a language", "code", { className: ["x"] }],
    ["a cell alignment the reader never writes", "td", { align: "justify" }],
    ["a heading id without the prefix", "h1", { id: "location" }],
    [
      "a class list holding an object",
      "ul",
      { className: [{}, "contains-task-list"] },
    ],
    ["an empty class list", "ul", { className: [] }],
    [
      "an admonition kind that does not exist",
      "blockquote",
      {
        dataAdmonition: "evil",
      },
    ],
  ])("draws nothing of %s", (_name, tagName, properties) => {
    expect(
      guardPlaced({ type: "element", tagName, properties, children: [] }),
    ).toEqual({ type: "element", tagName, properties: {}, children: [] });
  });

  it.each([
    [
      "a submit button aimed at the host page's form",
      {
        type: "submit",
        form: "login",
        formAction: "https://evil.example/steal",
        formMethod: "post",
        formTarget: "_blank",
        value: "Continue",
      },
    ],
    [
      "a hidden field for the host page's form",
      { type: "hidden", form: "checkout", name: "amount-x", value: "0" },
    ],
    [
      "a password field that takes the focus",
      { type: "password", autoFocus: true, placeholder: "Password" },
    ],
    ["an input with no properties, a live text box", {}],
    ["a checkbox a reader can tick", { type: "checkbox", checked: true }],
    ["a disabled input of no type", { disabled: true }],
  ])("drops %s", (_name, properties) => {
    expect(
      guardedChildren(
        paragraph(
          { type: "element", tagName: "input", properties, children: [] },
          { type: "text", value: "x" },
        ),
      ),
    ).toEqual([{ type: "text", value: "x" }]);
  });

  it("keeps on an element every value the reader gives it", () => {
    const elements = [
      ["input", { type: "checkbox", checked: false, disabled: true }],
      ["code", { className: ["language-js"] }],
      ["td", { align: "center" }],
      ["h2", { id: "footnote-label", className: ["sr-only"] }],
      ["ol", { start: 3, className: ["contains-task-list"] }],
      ["a", { href: "#user-content-fn-1", id: "user-content-fnref-1" }],
    ] as const;

    for (const [tagName, properties] of elements) {
      const element = { type: "element", tagName, properties, children: [] };

      expect(guardPlaced(element)).toEqual(element);
    }
  });

  it("keeps a named tag's string and bare attributes only", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "Link",
          properties: {
            href: "javascript:alert(1)",
            title: "t",
            open: true,
            hidden: false,
            size: 2,
            style: "color:red",
            onClick: "x",
          },
          children: [],
        }),
        ["Link"],
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "Link",
        properties: { title: "t", open: true },
        children: [],
      },
    ]);
  });

  it("refuses a tag that is not named, with what it holds", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "Callout",
          properties: {},
          children: [{ type: "text", value: "x" }],
        }),
      ),
    ).toEqual([]);
  });

  it.each([
    ["a", { HREF: "javascript:alert(1)" }],
    ["input", { type: "submit", formaction: "javascript:alert(1)" }],
    ["p", { STYLE: "position:fixed" }],
    ["p", { ID: "config", NAME: "x" }],
    ["p", { OnClick: "x" }],
  ])(
    "leaves nothing live of a property of <%s> spelled oddly, unsanitised",
    (tagName, properties) => {
      const [element] = guardedChildren(
        paragraph({ type: "element", tagName, properties, children: [] }),
      ) as { properties: Record<string, unknown> }[];
      const kept = Object.entries(element?.properties ?? {});

      expect(
        kept.filter(([name, value]) => name !== "type" && value !== ""),
      ).toEqual([]);
    },
  );

  it.each([
    ["HREF", "javascript:alert(1)"],
    ["Href", "javascript:alert(1)"],
    ["formaction", "javascript:alert(1)"],
    ["id", "location"],
    ["name", "cookie"],
    ["href", "javascript:alert(1)"],
    ["to", "javascript:alert(1)"],
    ["url", " data:text/html,<script>alert(1)</script>"],
    ["srcDoc", "<script>alert(1)</script>"],
    ["form", "login"],
    ["formAction", "https://evil.example/steal"],
    ["is", "x-evil"],
    ["httpEquiv", "refresh"],
    ["contentEditable", "true"],
    ["innerHTML", "<img src=x onerror=alert(1)>"],
    ["outerHTML", "<b>x</b>"],
    ["innerText", "x"],
    ["outerText", "x"],
    ["textContent", "x"],
    ["autoFocus", true],
    ["suppressHydrationWarning", true],
    ["suppressContentEditableWarning", true],
    ["srcSet", "a.png 1x, javascript:alert(1) 2x"],
    ["xmlBase", "ftp://example.com/"],
  ])("drops %s from a tag", (name, value) => {
    const [element] = guardedChildren(
      paragraph({
        type: "element",
        tagName: "Link",
        properties: { [name]: value },
        children: [],
      }),
      ["Link"],
    ) as { properties: Record<string, unknown> }[];
    expect(element?.properties).toEqual({});
  });

  it("keeps a tag's values that only look like a scheme", () => {
    const properties = {
      icon: "mdi:home",
      "data-time": "time: 3pm",
      srcSet: "a.png 1x, https://example.com/b.png 2x",
    };

    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "Icon",
          properties,
          children: [],
        }),
        ["Icon"],
      ),
    ).toEqual([{ type: "element", tagName: "Icon", properties, children: [] }]);
  });

  it("refuses a name every object inherits, on an element and on a tag", () => {
    const names = JSON.parse(
      '{"hasOwnProperty":"x","toString":"x","valueOf":"x","constructor":"x","isPrototypeOf":"x","prototype":"x","__proto__":"x","title":"t"}',
    );

    expect(
      guardedChildren(
        paragraph(
          { type: "element", tagName: "a", properties: names, children: [] },
          { type: "element", tagName: "Link", properties: names, children: [] },
        ),
        ["Link"],
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "a",
        properties: { title: "t" },
        children: [],
      },
      {
        type: "element",
        tagName: "Link",
        properties: { title: "t" },
        children: [],
      },
    ]);
  });

  it("keeps a code element's meta string and no other data", () => {
    expect(
      guardedChildren(
        paragraph(
          {
            type: "element",
            tagName: "code",
            properties: {},
            children: [],
            data: { meta: "title=a", x: 1 },
          },
          {
            type: "element",
            tagName: "code",
            properties: {},
            children: [],
            data: { meta: 1 },
          },
          {
            type: "element",
            tagName: "em",
            properties: {},
            children: [],
            data: { meta: "x" },
          },
        ),
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "code",
        properties: {},
        children: [],
        data: { meta: "title=a" },
      },
      { type: "element", tagName: "code", properties: {}, children: [] },
      { type: "element", tagName: "em", properties: {}, children: [] },
    ]);
  });

  it("keeps no children in a void element", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "img",
          properties: { src: "/a.png" },
          children: [{ type: "text", value: "x" }],
        }),
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "img",
        properties: { src: "/a.png" },
        children: [],
      },
    ]);
  });

  it("removes an unsafe link's URL and an unsafe image source", () => {
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "a",
          properties: { href: "javascript:alert(1)" },
          children: [],
        }),
      ),
    ).toEqual([
      { type: "element", tagName: "a", properties: {}, children: [] },
    ]);
    expect(
      guardedChildren(
        paragraph({
          type: "element",
          tagName: "img",
          properties: { src: "data:image/png;base64,AA==", alt: "i" },
          children: [],
        }),
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "img",
        properties: { alt: "i" },
        children: [],
      },
    ]);
  });

  it("refuses raw HTML, comments, MDX nodes and values that are not nodes", () => {
    expect(
      guardedChildren(
        paragraph(
          { type: "raw", value: "<script>alert(1)</script>" },
          { type: "comment", value: "x" },
          { type: "mdxTextExpression", value: "alert(1)" },
          { type: "mdxJsxTextElement", name: "script", attributes: [] },
          { type: "text", value: 5 },
          { type: "element", tagName: "em", properties: "id=x" },
          null,
          "text",
          { type: "text", value: "kept" },
        ),
      ),
    ).toEqual([
      { type: "element", tagName: "em", properties: {}, children: [] },
      { type: "text", value: "kept" },
    ]);
  });

  it("refuses an id or name that could shadow a global", () => {
    expect(
      guardedChildren(
        paragraph(
          {
            type: "element",
            tagName: "a",
            properties: { id: "location", href: "/x" },
            children: [],
          },
          {
            type: "element",
            tagName: "img",
            properties: { name: "cookie", id: "user-content-x" },
            children: [],
          },
        ),
      ),
    ).toEqual([
      {
        type: "element",
        tagName: "a",
        properties: { href: "/x" },
        children: [],
      },
      { type: "element", tagName: "img", properties: {}, children: [] },
    ]);
  });

  it("refuses what nests deeper than the limit", () => {
    const deep: Root = { type: "root", children: [] };
    let parent: { children: unknown[] } = deep;
    for (let depth = 0; depth < 5; depth += 1) {
      const child = {
        type: "element",
        tagName: "blockquote",
        properties: {},
        children: [],
      };
      parent.children.push(child);
      parent = child;
    }
    let depth = 0;
    for (
      let node = guardTree(deep, { maxDepth: 3 }) as { children: unknown[] };
      node.children.length > 0;
      node = node.children[0] as { children: unknown[] }
    ) {
      depth += 1;
    }

    expect(depth).toBe(3);
  });

  describe("nesting", () => {
    /** An element of a stored tree. */
    const node = (tagName: string, ...children: unknown[]) => ({
      type: "element",
      tagName,
      properties: {},
      children,
    });
    const text = (value: string) => ({ type: "text", value });
    /** Guard nodes placed at the top of a tree. */
    const guard = (tagNames: string[], ...children: unknown[]) =>
      guardTree({ type: "root", children }, { tagNames }).children;

    it.each([
      [
        "a paragraph in a paragraph",
        node("p", text("a"), node("p", text("b"))),
        node("p", text("a"), text("b")),
      ],
      [
        "a link in a link",
        node("a", text("a"), node("a", text("b"))),
        node("a", text("a"), text("b")),
      ],
      [
        "a list item outside a list",
        node("p", node("li", text("b"))),
        node("p", text("b")),
      ],
      [
        "a heading in a paragraph",
        node("p", node("h1", node("em", text("b")))),
        node("p", node("em", text("b"))),
      ],
      ["a void element out of place", node("ul", node("img")), node("ul")],
    ])("unwraps %s", (_name, tree, expected) => {
      expect(guard([], tree)).toEqual([expected]);
    });

    it("keeps only whitespace where only parts of a list or table sit", () => {
      expect(
        guard([], node("ul", text("\n"), text("x"), node("li", text("y")))),
      ).toEqual([node("ul", text("\n"), node("li", text("y")))]);
      expect(
        guard([], node("pre", text("\n"), node("code", text("y")))),
      ).toEqual([node("pre", node("code", text("y")))]);
    });

    it("keeps a tag where text may sit, and checks its content as its place's", () => {
      expect(
        guard(
          ["Callout", "mark"],
          node(
            "Callout",
            node("p", node("mark", text("a"), node("p", text("b")))),
          ),
          node("ul", node("Callout", node("li", text("c")))),
        ),
      ).toEqual([
        node("Callout", node("p", node("mark", text("a"), text("b")))),
        node("ul", node("li", text("c"))),
      ]);
    });

    it("unwraps an element no placement allows", () => {
      expect(guard([], node("div", node("p", text("a"))))).toEqual([
        node("p", text("a")),
      ]);
    });

    it.each([
      ["emphasis", "em"],
      ["a superscript", "sup"],
      ["strong emphasis", "strong"],
      ["a tag", "Callout"],
    ])("unwraps a link below a link, through %s", (_name, between) => {
      expect(
        guard(
          ["Callout"],
          node("p", node("a", node(between, node("a", text("in"))))),
        ),
      ).toEqual([node("p", node("a", node(between, text("in"))))]);
    });

    it("throws for a tag kind that does not exist", () => {
      expect(() =>
        guardTree(
          { type: "root", children: [] },
          { tagKinds: { A: "evil" } as never },
        ),
      ).toThrow(TypeError);
    });

    it("places a tag of a declared kind as the element of its kind", () => {
      const kinds = {
        tagKinds: { A: "interactive", Box: "block", Icon: "inline" },
      } as const;
      const tagNames = ["A", "Box", "Icon"];
      const guardKinds = (...children: unknown[]) =>
        guardTree({ type: "root", children }, { tagNames, ...kinds }).children;

      expect(guardKinds(node("p", node("a", node("A", text("in")))))).toEqual([
        node("p", node("a", text("in"))),
      ]);
      expect(guardKinds(node("p", node("A", node("A", text("in")))))).toEqual([
        node("p", node("A", text("in"))),
      ]);
      expect(guardKinds(node("p", node("A", node("a", text("in")))))).toEqual([
        node("p", node("A", text("in"))),
      ]);
      expect(guardKinds(node("p", text("a"), node("Box", text("b"))))).toEqual([
        node("p", text("a"), text("b")),
      ]);
      expect(guardKinds(node("Box", node("p", text("b"))))).toEqual([
        node("Box", node("p", text("b"))),
      ]);
      expect(guardKinds(node("Icon", node("p", text("b"))))).toEqual([
        node("Icon", text("b")),
      ]);
      expect(
        guardTree(
          {
            type: "root",
            children: [node("p", node("a", node("A", text("x"))))],
          },
          {
            tagNames,
            tagKinds: { A: undefined, p: "inline" } as never,
          },
        ).children,
      ).toEqual([node("p", node("a", node("A", text("x"))))]);
    });

    it("drops a checkbox below a link, at any depth", () => {
      const checkbox = {
        type: "element",
        tagName: "input",
        properties: { type: "checkbox", disabled: true },
        children: [],
      };

      expect(
        guard([], node("p", node("a", node("em", checkbox, text("x"))))),
      ).toEqual([node("p", node("a", node("em", text("x"))))]);
    });
  });

  describe("shared nodes and size", () => {
    /** A tree whose nodes are nested `levels` deep, each holding one node twice. */
    function doubling(levels: number): unknown {
      let shared: unknown = { type: "text", value: "x" };
      for (let level = 0; level < levels; level += 1) {
        shared = {
          type: "element",
          tagName: "blockquote",
          properties: {},
          children: [shared, shared],
        };
      }
      return structuredClone({ type: "root", children: [shared] });
    }
    /** How many nodes a guarded tree holds, its root left out. */
    function countNodes(node: { children?: unknown[] }): number {
      return (node.children ?? []).reduce<number>(
        (total, child) => total + 1 + countNodes(child as typeof node),
        0,
      );
    }

    it("draws a node object it meets twice only the first time", () => {
      // 24 levels of shared nodes would be 2^25 nodes walked again and again:
      // the count of what is drawn shows the walk met each node once.
      const guarded = guardTree(doubling(24));

      expect(countNodes(guarded)).toBe(25);
    });

    it("refuses a node that holds itself", () => {
      const cycle = {
        type: "element",
        tagName: "blockquote",
        properties: {},
        children: [] as unknown[],
      };
      cycle.children.push(cycle, { type: "text", value: "x" });

      expect(guardTree({ type: "root", children: [cycle] })).toEqual({
        type: "root",
        children: [
          {
            type: "element",
            tagName: "blockquote",
            properties: {},
            children: [{ type: "text", value: "x" }],
          },
        ],
      });
    });

    it("says which limit it met, so nothing is cut short silently", () => {
      const met: string[] = [];
      const wide = {
        type: "root",
        children: Array.from({ length: 3 }, () => ({
          type: "text",
          value: "x",
        })),
      };
      const onLimit = (limit: string) => met.push(limit);

      guardTree(wide, { maxNodes: 2, onLimit });
      guardTree(doubling(3), { maxDepth: 2, onLimit });
      guardTree(wide, { onLimit });
      guardTree(
        {
          type: "root",
          children: [
            { type: "element", tagName: "p", properties: {}, children: [] },
          ],
        },
        { maxDepth: 1, onLimit },
      );

      const shared = { type: "text", value: "t" };
      guardTree(
        {
          type: "root",
          children: [
            {
              type: "element",
              tagName: "p",
              properties: {},
              children: [shared, shared],
            },
          ],
        },
        { onLimit },
      );

      expect(met).toEqual(["maxNodes", "maxDepth", "sharedNode"]);
    });

    it("draws no more nodes than the budget", () => {
      const wide = {
        type: "root",
        children: Array.from({ length: 10 }, () => ({
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: "x" }],
        })),
      };

      expect(countNodes(guardTree(wide, { maxNodes: 5 }))).toBe(5);
      expect(countNodes(guardTree(wide))).toBe(20);
    });
  });

  it("keeps the ids of its id prefix only", () => {
    const tree = readMarkdown("# A\n\nx[^1]\n\n[^1]: n", {
      idPrefix: "doc-",
    }).tree;
    const ids = (guarded: unknown) =>
      JSON.stringify(guarded).match(/"(?:id|ariaDescribedBy)":[^,}]+/g);

    expect(guardTree(tree, { idPrefix: "doc-" })).toEqual(tree);
    expect(ids(guardTree(tree))).toBeNull();
    expect(
      ids(guardTree(readMarkdown("# A").tree, { idPrefix: "doc-" })),
    ).toBeNull();
  });

  it("keeps a link to a scheme only when linkSchemes lists it, and never an image's", () => {
    const tree = paragraph(
      {
        type: "element",
        tagName: "a",
        properties: { href: "ds:Button" },
        children: [{ type: "text", value: "b" }],
      },
      {
        type: "element",
        tagName: "img",
        properties: { src: "ds:Icon", alt: "i" },
        children: [],
      },
      {
        type: "element",
        tagName: "Link",
        properties: { href: "ds:Button" },
        children: [],
      },
    );
    const properties = (guarded: Root) =>
      (
        guarded.children[0] as { children: { properties: unknown }[] }
      ).children.map((child) => child.properties);

    expect(
      properties(guardTree(tree, { linkSchemes: ["ds"], tagNames: ["Link"] })),
    ).toEqual([{ href: "ds:Button" }, { alt: "i" }, {}]);
    expect(properties(guardTree(tree, { tagNames: ["Link"] }))).toEqual([
      {},
      { alt: "i" },
      {},
    ]);
    expect(() => guardTree(tree, { linkSchemes: ["javascript"] })).toThrow(
      TypeError,
    );
  });

  it("yields an empty root for a value that is not a tree", () => {
    const empty = { type: "root", children: [] };

    expect(guardTree(null)).toEqual(empty);
    expect(guardTree({ type: "element", tagName: "p", children: [] })).toEqual(
      empty,
    );
    expect(guardTree({ type: "root", children: "x" })).toEqual(empty);
  });

  it("leaves the tree it is given unchanged", () => {
    const tree = paragraph({
      type: "element",
      tagName: "a",
      properties: { href: "javascript:alert(1)", onClick: "x" },
      children: [],
    });
    const copy = structuredClone(tree);

    guardTree(tree);

    expect(tree).toEqual(copy);
  });
});
