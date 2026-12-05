import type { Root } from "hast";
import { describe, expect, it } from "vitest";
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
      "a submit button aimed at the host page's form",
      "input",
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
      "input",
      { type: "hidden", form: "checkout", name: "amount-x", value: "0" },
    ],
    [
      "a password field that takes the focus",
      "input",
      { type: "password", autoFocus: true, placeholder: "Password" },
    ],
    [
      "an editable overlay",
      "div",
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
      guardedChildren(
        paragraph({ type: "element", tagName, properties, children: [] }),
      ),
    ).toEqual([{ type: "element", tagName, properties: {}, children: [] }]);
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

    expect(
      guardedChildren(
        paragraph(
          ...elements.map(([tagName, properties]) => ({
            type: "element",
            tagName,
            properties,
            children: [],
          })),
        ),
      ),
    ).toEqual(
      elements.map(([tagName, properties]) => ({
        type: "element",
        tagName,
        properties,
        children: [],
      })),
    );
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
            tagName: "p",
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
      { type: "element", tagName: "p", properties: {}, children: [] },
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

  it("empties an unsafe link", () => {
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
      { type: "element", tagName: "a", properties: { href: "" }, children: [] },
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
          { type: "element", tagName: "span", properties: "id=x" },
          null,
          "text",
          { type: "text", value: "kept" },
        ),
      ),
    ).toEqual([
      { type: "element", tagName: "span", properties: {}, children: [] },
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
        tagName: "div",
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
