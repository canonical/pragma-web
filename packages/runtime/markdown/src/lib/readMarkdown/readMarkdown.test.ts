import type { Element, Root } from "hast";
import { toString as getText } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import { describe, expect, it, vi } from "vitest";
import {
  CORPUS_TAGS,
  featureDocuments,
  hostileDocuments,
  proseDocuments,
} from "../../testing/corpus.js";
import {
  admonitionDocument,
  duplicateHeadingsDocument,
  footnoteDocument,
  gfmDocument,
  hostileDocument,
  proseDocument,
} from "../../testing/fixtures.js";
import guardTree from "../guardTree/guardTree.js";
import readMarkdown from "./readMarkdown.js";

/** The elements of a tree with a given tag, in document order. */
function elements(tree: unknown, tagName: string): Element[] {
  const found: Element[] = [];
  visit(tree as Root, "element", (element: Element) => {
    if (element.tagName === tagName) {
      found.push(element);
    }
  });
  return found;
}

describe("readMarkdown", () => {
  it("reads GitHub-flavoured Markdown into an HTML syntax tree", () => {
    const { tree, errors } = readMarkdown(gfmDocument);

    expect(errors).toEqual([]);
    expect(tree.type).toBe("root");
    expect(elements(tree, "td")).toHaveLength(2);
    expect(
      elements(tree, "input").map((input) => input.properties.checked),
    ).toEqual([true, false]);
    expect(getText(elements(tree, "del")[0] as Element)).toBe("Struck");
    expect(elements(tree, "code")[1]?.properties.className).toEqual([
      "language-js",
    ]);
  });

  it("marks admonitions and gives headings their rendered ids", () => {
    const quotes = elements(
      readMarkdown(admonitionDocument).tree,
      "blockquote",
    );
    expect(quotes.map((quote) => quote.properties.dataAdmonition)).toEqual([
      "note",
      "tip",
      "important",
      "warning",
      "caution",
      undefined,
    ]);

    const headings = elements(
      readMarkdown(duplicateHeadingsDocument).tree,
      "h1",
    ).concat(elements(readMarkdown(duplicateHeadingsDocument).tree, "h2"));
    expect(headings.map((heading) => heading.properties.id)).toEqual([
      "user-content-hello-world",
      "user-content-hello-world-1",
      "footnote-label",
    ]);
  });

  it("links footnote references to their notes", () => {
    const { tree } = readMarkdown(footnoteDocument);
    const ids = new Set(elements(tree, "li").map((item) => item.properties.id));

    for (const link of elements(tree, "a")) {
      const href = String(link.properties.href);
      if (href.startsWith("#user-content-fn-")) {
        expect(ids).toContain(href.slice(1));
      }
    }
  });

  it("reads a footnote definition that follows a quote's paragraph", () => {
    const { tree } = readMarkdown("> a\n[^n]: x\n\nb[^n]");

    expect(getText(elements(tree, "blockquote")[0] as Element)).toBe("\na\n");
    expect(elements(tree, "li").map((item) => item.properties.id)).toEqual([
      "user-content-fn-n",
    ]);
  });

  it("moves a footnote reference in a link's text to just after the link", () => {
    const { tree } = readMarkdown("[a [^1] b](https://x) c\n\n[^1]: n");
    const [paragraph] = tree.children as Element[];

    expect(
      elements(paragraph, "a").map((link) => link.properties.href),
    ).toEqual(["https://x", "#user-content-fn-1"]);
    expect(getText(paragraph as Element)).toBe("a  b1 c");
    expect(elements(tree, "li")).toHaveLength(1);
  });

  it("draws an autolink in a link's text as its text", () => {
    const { tree } = readMarkdown("[<https://a.example>](c) [x <a@b.co> y](d)");

    expect(elements(tree, "a").map((link) => link.properties.href)).toEqual([
      "c",
      "d",
    ]);
    expect(getText(tree)).toBe("https://a.example x a@b.co y");
  });

  it("puts the id prefix before every id it writes and every reference to one", () => {
    const source = "# A\n\nx[^1]\n\n[^1]: n";
    const ids = (tree: unknown) =>
      ["h1", "h2", "li", "a"].flatMap((tagName) =>
        elements(tree, tagName).map((element) => [
          element.properties.id,
          element.properties.href,
          element.properties.ariaDescribedBy,
        ]),
      );

    expect(ids(readMarkdown(source, { idPrefix: "doc-" }).tree)).toEqual([
      ["doc-user-content-a", undefined, undefined],
      ["doc-footnote-label", undefined, undefined],
      ["doc-user-content-fn-1", undefined, undefined],
      [
        "doc-user-content-fnref-1",
        "#doc-user-content-fn-1",
        ["doc-footnote-label"],
      ],
      [undefined, "#doc-user-content-fnref-1", undefined],
    ]);
    expect(ids(readMarkdown(source).tree)).toEqual([
      ["user-content-a", undefined, undefined],
      ["footnote-label", undefined, undefined],
      ["user-content-fn-1", undefined, undefined],
      ["user-content-fnref-1", "#user-content-fn-1", ["footnote-label"]],
      [undefined, "#user-content-fnref-1", undefined],
    ]);
  });

  describe("link schemes of the caller's", () => {
    const hrefs = (source: string, options = {}) =>
      elements(readMarkdown(source, options).tree, "a").map(
        (link) => link.properties.href,
      );

    it.each([true, false])(
      "keeps a link to a listed scheme as written (sanitize: %s)",
      (sanitize) => {
        const source =
          "Use a [Button](ds:Button) or [the tab][r] or <ds:Tab>.\n\n[r]: DS:Tab";

        expect(hrefs(source, { sanitize, linkSchemes: ["ds"] })).toEqual([
          "ds:Button",
          "DS:Tab",
          "ds:Tab",
        ]);
        expect(hrefs(source, { sanitize })).toEqual([
          undefined,
          undefined,
          undefined,
        ]);
      },
    );

    it("keeps no listed scheme in an image, nor in a tag's attribute", () => {
      const { tree, errors } = readMarkdown(
        '![i](ds:Icon) <Link href="ds:Button">b</Link>',
        { linkSchemes: ["ds"], tags: ["Link"] },
      );

      expect(elements(tree, "img")[0]?.properties).toEqual({ alt: "i" });
      expect(errors).toHaveLength(1);
    });

    it.each([
      ["javascript"],
      ["VBScript"],
      ["data"],
      ["blob"],
      ["file"],
      ["1ds"],
      ["ds:"],
      [""],
    ])("throws for a scheme that may not be listed: %j", (scheme) => {
      expect(() => readMarkdown("x", { linkSchemes: [scheme] })).toThrow(
        TypeError,
      );
    });
  });

  it.each(['x y"', "1a", "-a", "a:b", "é", "x"])(
    "throws for an id prefix that is not a name: %j",
    (idPrefix) => {
      expect(() => readMarkdown("# A", { idPrefix })).toThrow(TypeError);
      expect(() =>
        guardTree({ type: "root", children: [] }, { idPrefix }),
      ).toThrow(TypeError);
    },
  );

  it("removes raw HTML and unsafe links when sanitising", () => {
    const { tree } = readMarkdown(hostileDocument);

    expect(elements(tree, "script")).toEqual([]);
    expect(elements(tree, "img")).toEqual([]);
    expect(getText(tree)).not.toContain("<script>");
    expect(elements(tree, "a")[0]?.properties.href).toBeUndefined();
  });

  it("keeps raw HTML as text and removes unsafe URLs when not sanitising", () => {
    const { tree } = readMarkdown(hostileDocument, { sanitize: false });

    expect(elements(tree, "script")).toEqual([]);
    expect(getText(tree)).toContain("<script>alert(1)</script>");
    expect(elements(tree, "a")[0]?.properties).toEqual({});
  });

  it.each([true, false])(
    "removes an unsafe image source and link URL (sanitize: %s)",
    (sanitize) => {
      const { tree } = readMarkdown("![i](javascript:x) [a](data:x)", {
        sanitize,
      });

      expect(elements(tree, "img")[0]?.properties).toEqual({ alt: "i" });
      expect(elements(tree, "a")[0]?.properties).toEqual({});
    },
  );

  it("keeps safe links and code meta", () => {
    const { tree } = readMarkdown(proseDocument);

    expect(elements(tree, "a").map((link) => link.properties.href)).toEqual([
      "./page#part",
      "https://example.com",
      "mailto:someone@example.com",
    ]);
    expect(elements(tree, "img")[0]?.properties.src).toBe(
      "https://example.com/a.png",
    );
  });

  it.each([
    ["GitHub-flavoured Markdown", gfmDocument],
    ["admonitions", admonitionDocument],
    ["footnotes", footnoteDocument],
    ["prose", proseDocument],
  ])("returns plain data for %s", (_name, source) => {
    for (const sanitize of [true, false]) {
      const { tree } = readMarkdown(source, { sanitize });
      expect(JSON.parse(JSON.stringify(tree))).toEqual(tree);
    }
  });

  it("does not load React", async () => {
    vi.resetModules();
    vi.doMock("react", () => {
      throw new Error("readMarkdown loaded react");
    });
    vi.doMock("react/jsx-runtime", () => {
      throw new Error("readMarkdown loaded react/jsx-runtime");
    });
    try {
      const module = await import("./readMarkdown.js");
      expect(module.default("# Hi").tree.type).toBe("root");
    } finally {
      vi.doUnmock("react");
      vi.doUnmock("react/jsx-runtime");
      vi.resetModules();
    }
  });

  describe("with tags", () => {
    const tags = ["Callout", "Icon", "Link"];

    it("reads an allowed tag into an element with string attributes", () => {
      const { tree, errors } = readMarkdown(
        '<Callout title="Hi" open>\n\n**Bold**\n\n</Callout>',
        { tags },
      );

      expect(errors).toEqual([]);
      expect(tree.children[0]).toMatchObject({
        type: "element",
        tagName: "Callout",
        properties: { title: "Hi", open: true },
      });
      expect(elements(tree, "strong")).toHaveLength(1);
    });

    it("takes the paragraph away from a line that holds only tags", () => {
      const { tree } = readMarkdown(
        '<Icon icon="a" /> <Link href="/b">B</Link>',
        { tags },
      );

      expect(elements(tree, "p")).toEqual([]);
      expect(
        tree.children.flatMap((child) =>
          child.type === "element" ? [child.tagName] : [],
        ),
      ).toEqual(["Icon", "Link"]);
    });

    it("keeps whitespace HTML does not collapse between unwrapped tags", () => {
      const { tree } = readMarkdown('<Icon icon="a" />\f<Icon icon="b" />', {
        tags,
      });

      expect(tree.children.map((child) => child.type)).toEqual([
        "element",
        "text",
        "text",
        "text",
        "element",
      ]);
    });

    it("keeps the paragraph around a tag in a line of text", () => {
      const { tree } = readMarkdown('Status: <Icon icon="a" /> done.', {
        tags,
      });

      expect(elements(tree, "p")).toHaveLength(1);
    });

    it("takes the tags from a components map, without the entries that have no component", () => {
      const read = readMarkdown("<Callout>a</Callout> <Badge />", {
        tags: { Callout: () => null, Badge: undefined, a: () => null },
      });

      expect(read.errors.map((error) => error.message)).toEqual([
        "`<Badge>` is not an allowed tag",
      ]);
    });

    it("reports a tag out of place for its kind, and reads the text as plain Markdown", () => {
      const { tree, errors } = readMarkdown(
        "text <Callout>block</Callout> more\n\n[<A>in</A>](https://ok)",
        {
          tags: ["A", "Callout"],
          tagKinds: { A: "interactive", Callout: "block" },
        },
      );

      expect(errors).toEqual([
        {
          line: 1,
          column: 6,
          message: "`<Callout>` is a block tag, which may not sit here",
        },
        {
          line: 3,
          column: 2,
          message: "`<A>` is an interactive tag, which may not sit here",
        },
      ]);
      expect(elements(tree, "Callout")).toEqual([]);
      expect(
        readMarkdown("<Callout>\n\nblock\n\n</Callout>\n\nSee <A>x</A>.", {
          tags: ["A", "Callout"],
          tagKinds: { A: "interactive", Callout: "block" },
        }).errors,
      ).toEqual([]);
      expect(() =>
        readMarkdown("x", { tagKinds: { A: "evil" } as never }),
      ).toThrow(TypeError);
    });

    it("ignores names that are not tag names", () => {
      expect(readMarkdown("<em>x</em>", { tags: ["em"] })).toEqual(
        readMarkdown("<em>x</em>"),
      );
    });

    it.each([
      ["<Marquee>x</Marquee>", 1, 1, "`<Marquee>` is not an allowed tag"],
      [
        "a <kbd>b</kbd>",
        1,
        3,
        "`<kbd>` is an HTML element; only tags that start with a capital letter are allowed",
      ],
      ["<>x</>", 1, 1, "Fragments (`<>`) are not allowed"],
      [
        "<Icon\n  size={2} />",
        2,
        3,
        "Attribute `size` must be a quoted string",
      ],
      ["<Icon {...x} />", 1, 7, "Spread attributes are not allowed"],
      ['<Icon onClick="x" />', 1, 7, "Attribute `onClick` is not allowed"],
      ['<Icon style="x" />', 1, 7, "Attribute `style` is not allowed"],
    ])("reports %j at %i:%i", (source, line, column, message) => {
      const { errors } = readMarkdown(source, { tags });

      expect(errors).toEqual([{ line, column, message }]);
    });

    it("reports what the parser cannot read, with its position", () => {
      const { errors } = readMarkdown('one\n\n<Callout title="x">', {
        tags,
      });

      expect(errors).toHaveLength(1);
      expect(errors[0]).toMatchObject({ line: 3 });
      expect(errors[0]?.message).toMatch(/closing tag/i);
    });

    it("reads a text with problems as plain Markdown", () => {
      const source = "**Bold** <Marquee>x</Marquee>";
      const { tree, errors } = readMarkdown(source, { tags });

      expect(errors).toHaveLength(1);
      expect(tree).toEqual(readMarkdown(source).tree);
    });

    it("reports a tag's unsafe URL and reads the text as plain Markdown", () => {
      const source = '<Link href="javascript:alert(1)">x</Link>';

      for (const sanitize of [true, false]) {
        const { tree, errors } = readMarkdown(source, { tags, sanitize });

        expect(errors).toHaveLength(1);
        expect(tree).toEqual(readMarkdown(source, { sanitize }).tree);
      }
    });

    it("lets a tag keep other attributes, and ids and names with a hyphen", () => {
      const { tree, errors } = readMarkdown(
        '<Link href="/x" id="intro-link" name="intro-link" iconSet="brand" data-x="1" aria-label="l">x</Link>',
        { tags },
      );

      expect(errors).toEqual([]);
      expect(tree.children[0]).toMatchObject({
        properties: {
          href: "/x",
          id: "intro-link",
          name: "intro-link",
          iconSet: "brand",
          "data-x": "1",
          "aria-label": "l",
        },
      });
    });

    it.each([
      ['<Link HREF="javascript:alert(1)">x</Link>', "HREF"],
      ['<Link Href="javascript:alert(1)">x</Link>', "Href"],
      ['<Link ONCLICK="x">x</Link>', "ONCLICK"],
      ['<Link Style="x">x</Link>', "Style"],
    ])(
      "refuses %s, an attribute not in its canonical spelling",
      (source, name) => {
        const { errors } = readMarkdown(source, { tags });

        expect(errors).toHaveLength(1);
        expect(errors[0]?.message).toContain(`\`${name}\``);
      },
    );

    it.each([
      ['<Link id="location">x</Link>', "id"],
      ['<Link name="cookie">x</Link>', "name"],
    ])("refuses %s, a name that could shadow a global", (source, name) => {
      expect(readMarkdown(source, { tags }).errors[0]?.message).toBe(
        `Attribute \`${name}\` must contain a hyphen, so it cannot shadow a global`,
      );
    });

    it.each([
      "hasOwnProperty",
      "toString",
      "valueOf",
      "constructor",
      "isPrototypeOf",
      "propertyIsEnumerable",
      "toLocaleString",
      "prototype",
    ])("refuses %s, a name every object inherits", (name) => {
      const { errors } = readMarkdown(`<Link ${name}="x">y</Link>`, { tags });

      expect(errors).toEqual([
        { line: 1, column: 7, message: `Attribute \`${name}\` is not allowed` },
      ]);
    });

    it.each([
      ["srcDoc", '<Link srcDoc="<script>x</script>">x</Link>'],
      ["is", '<Link is="x-evil">x</Link>'],
      ["form", '<Link form="login">x</Link>'],
      ["formAction", '<Link formAction="https://evil.example/">x</Link>'],
      ["formMethod", '<Link formMethod="post">x</Link>'],
      ["formTarget", '<Link formTarget="_top">x</Link>'],
      ["formEncType", '<Link formEncType="text/plain">x</Link>'],
      ["formNoValidate", "<Link formNoValidate>x</Link>"],
      ["httpEquiv", '<Link httpEquiv="refresh">x</Link>'],
      ["contentEditable", "<Link contentEditable>x</Link>"],
      ["innerHTML", '<Link innerHTML="<img src=x onerror=alert(1)>">x</Link>'],
      ["outerHTML", '<Link outerHTML="<b>x</b>">x</Link>'],
      ["innerText", '<Link innerText="x">x</Link>'],
      ["outerText", '<Link outerText="x">x</Link>'],
      ["textContent", '<Link textContent="x">x</Link>'],
      ["autoFocus", "<Link autoFocus>x</Link>"],
      ["suppressHydrationWarning", "<Link suppressHydrationWarning>x</Link>"],
      [
        "suppressContentEditableWarning",
        "<Link suppressContentEditableWarning>x</Link>",
      ],
    ])(
      "refuses %s, which changes what the page around it does",
      (name, source) => {
        expect(readMarkdown(source, { tags }).errors).toEqual([
          {
            line: 1,
            column: 7,
            message: `Attribute \`${name}\` is not allowed`,
          },
        ]);
      },
    );

    it.each([
      ["to", "javascript:alert(1)"],
      ["url", "data:text/html,<script>alert(1)</script>"],
      ["link", "VBScript:msgbox"],
      ["destination", "blob:https://example.com/id"],
      ["target", "file:///etc/passwd"],
      ["to", "\tjava\nscript:alert(1)"],
      ["to", " \u0001javascript:alert(1)"],
    ])(
      "refuses %s=%j, a scheme that runs code or loads a document, whatever the name",
      (name, value) => {
        const { errors } = readMarkdown(`<Link ${name}="${value}">x</Link>`, {
          tags,
        });

        expect(errors).toHaveLength(1);
        expect(errors[0]).toMatchObject({ line: 1, column: 7 });
        expect(errors[0]?.message).toContain(`Attribute \`${name}\``);
      },
    );

    it.each([
      ["imageSrc", "tel:+44"],
      ["profileHref", "ssh://example.com"],
      ["xmlBase", "ftp://example.com/"],
      ["href", " https://example.com"],
      ["srcSet", "a.png 1x, javascript:alert(1) 2x"],
      ["imageSrcSet", "a.png 1x,b.png 2x, data:image/png;base64,AA 3x"],
      ["ping", "https://ok.example x:y"],
    ])(
      "refuses a URL attribute %s=%j whose scheme is not allowed",
      (name, value) => {
        const { errors } = readMarkdown(`<Link ${name}="${value}">x</Link>`, {
          tags,
        });

        expect(errors).toEqual([
          {
            line: 1,
            column: 7,
            message: `Attribute \`${name}\` must hold a relative URL or one using http, https, irc, ircs, mailto or xmpp`,
          },
        ]);
      },
    );

    it.each([
      ["icon", "mdi:home"],
      ["data-time", "time: 3pm"],
      ["title", "javascript is fun"],
      ["label", "Data and files"],
      ["srcSet", "a.png 1x, https://example.com/b.png 2x"],
      ["href", "//example.com/a"],
    ])("keeps %s=%j as written", (name, value) => {
      const { tree, errors } = readMarkdown(
        `<Link ${name}="${value}">x</Link>`,
        { tags, sanitize: false },
      );

      expect(errors).toEqual([]);
      expect(tree.children[0]).toMatchObject({ properties: { [name]: value } });
    });

    it("keeps a tag's URL that the sanitiser keeps, sanitised or not", () => {
      for (const sanitize of [true, false]) {
        const { tree, errors } = readMarkdown(
          '<Link src="mailto:a@example.com" cite="irc://irc.example.com">x</Link>',
          { tags, sanitize },
        );

        expect(errors).toEqual([]);
        expect(tree.children[0]).toMatchObject({
          properties: {
            src: "mailto:a@example.com",
            cite: "irc://irc.example.com",
          },
        });
      }
    });
  });

  describe("limits", () => {
    /** The tree of a refused text: the text, in one paragraph. */
    const asText = (source: string) => ({
      type: "root",
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: source }],
        },
      ],
    });

    it("refuses a text longer than the limit, before parsing", () => {
      expect(readMarkdown("**abcdef**", { limits: { maxLength: 5 } })).toEqual({
        tree: asText("**abcdef**"),
        errors: [
          {
            line: 1,
            column: 1,
            message: "The text is too long: 10 characters (the limit is 5)",
          },
        ],
      });
    });

    it("refuses more than 64 KiB by default", () => {
      expect(readMarkdown("a".repeat(65_537)).errors).toHaveLength(1);
      expect(readMarkdown("a".repeat(65_536)).errors).toEqual([]);
    });

    it.each([
      ["plain Markdown", []],
      ["tags", ["Callout"]],
    ])("refuses a text that nests too deep, in %s", (_name, tags) => {
      const source = "a\n\n> - > - > x";
      const { tree, errors } = readMarkdown(source, {
        tags,
        limits: { maxDepth: 5 },
      });

      expect(tree).toEqual(asText(source));
      expect(errors).toEqual([
        {
          line: 3,
          column: 1,
          message: "The text nests too deep (the limit is 5 levels)",
        },
      ]);
    });

    it("refuses inline markup that nests too deep, where it starts", () => {
      const source = `a\n\n  ${"*".repeat(300)}b${"*".repeat(300)}`;

      expect(readMarkdown(source).errors).toEqual([
        {
          line: 3,
          column: 3,
          message: "The text nests too deep (the limit is 128 levels)",
        },
      ]);
    });

    it("lets a caller raise a limit", () => {
      const source = `${"> ".repeat(20)}x`;

      expect(
        readMarkdown(source, { limits: { maxDepth: 10 } }).errors,
      ).toHaveLength(1);
      expect(readMarkdown(source, { limits: { maxDepth: 40 } }).errors).toEqual(
        [],
      );
    });

    it("refuses deep nesting before it can overflow the stack", () => {
      for (const source of [
        `${">".repeat(20_000)} x`,
        `${"- ".repeat(20_000)}x`,
        `${"*".repeat(30_000)}x${"*".repeat(30_000)}`,
      ]) {
        expect(readMarkdown(source).errors[0]?.message).toBe(
          "The text nests too deep (the limit is 128 levels)",
        );
      }
    });

    it("refuses a tree its parts nest too deep together", () => {
      const source = `${"<Callout>\n".repeat(100)}${"> ".repeat(100)}x\n${"</Callout>\n".repeat(100)}`;

      expect(readMarkdown(source, { tags: ["Callout"] }).errors).toEqual([
        {
          line: 1,
          column: 1,
          message: "The text nests too deep (the limit is 128 levels)",
        },
      ]);
    });

    it("refuses deeply nested tags without falling back", () => {
      const source = `${'<Callout title="a">\n\n'.repeat(200)}x\n\n${"</Callout>\n\n".repeat(200)}`;
      const { tree, errors } = readMarkdown(source, { tags: ["Callout"] });

      expect(tree).toEqual(asText(source));
      expect(errors).toEqual([
        {
          line: 257,
          column: 1,
          message: "The text nests too deep (the limit is 128 levels)",
        },
      ]);
    });
  });

  it("drops source positions from the tree", () => {
    visit(readMarkdown(proseDocument).tree as Root, (node) => {
      expect(node.position).toBeUndefined();
    });
  });

  describe("corpus", () => {
    it.each(
      [...featureDocuments, ...proseDocuments, ...hostileDocuments].map(
        (document) => [document.id, document],
      ),
    )("reports the expected problems for %s", (_id, document) => {
      expect(
        readMarkdown(document.source, { tags: CORPUS_TAGS }).errors,
      ).toHaveLength(document.errors);
    });

    it.each(proseDocuments.map((document) => [document.id, document]))(
      "reads prose %s the same with tags as without",
      (_id, document) => {
        expect(
          readMarkdown(document.source, { tags: CORPUS_TAGS }).tree,
        ).toEqual(readMarkdown(document.source).tree);
      },
    );

    it.each(hostileDocuments.map((document) => [document.id, document]))(
      "reads %s into nothing that runs",
      (_id, document) => {
        for (const tags of [[], CORPUS_TAGS]) {
          for (const sanitize of [true, false]) {
            const { tree } = readMarkdown(document.source, { tags, sanitize });
            visit(tree, "element", (element: Element) => {
              expect(element.tagName).not.toMatch(
                /^(script|style|iframe|object|embed|svg|math|form)$/i,
              );
              for (const [name, value] of Object.entries(element.properties)) {
                expect(name).not.toMatch(
                  /^on|^dangerouslySetInnerHTML$|^style$/i,
                );
                expect(String(value)).not.toMatch(
                  /^\s*(javascript|vbscript|data):/i,
                );
              }
            });
          }
        }
      },
    );
  });
});
