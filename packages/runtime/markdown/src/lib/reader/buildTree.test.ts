import { describe, expect, it } from "vitest";
import readMarkdown from "../readMarkdown/readMarkdown.js";
import type { MarkdownContent } from "../tree/types.js";

/** Write a tree's content as compact HTML, to compare what it draws. */
function toHtml(nodes: readonly MarkdownContent[]): string {
  return nodes
    .map((node) => {
      if (node.type === "text") {
        return node.value;
      }
      const attributes = Object.entries(node.properties)
        .map(([name, value]) => ` ${name}="${String(value)}"`)
        .join("");
      return `<${node.tagName}${attributes}>${toHtml(node.children)}</${node.tagName}>`;
    })
    .join("");
}

/** Read a text and write it as compact HTML. */
function read(source: string, tags: string[] = []): string {
  return toHtml(readMarkdown(source, { tags }).tree.children);
}

describe("the tree the reader builds", () => {
  describe("where markdown-it reads otherwise than the specifications", () => {
    it.each([
      [
        "a quote line indented as code after an empty quote",
        ">\n\t>",
        "<blockquote>\n</blockquote>\n<pre><code>>\n</code></pre>",
      ],
      [
        "a quote line indented as code after a paragraph",
        "> a\n\t> b",
        "<blockquote>\n<p>a\n> b</p>\n</blockquote>",
      ],
      [
        "a table header that opens a quote",
        "> a|b\n-|-",
        "<blockquote>\n<p>a|b\n-|-</p>\n</blockquote>",
      ],
      [
        "a table header that opens a list item",
        "- a|b\n-|-",
        "<ul>\n<li>a|b\n-|-</li>\n</ul>",
      ],
      [
        "a delimiter row with no pipe",
        "|-\n--",
        '<h2 id="user-content--">|-</h2>',
      ],
      [
        "a definition over an empty list item",
        "[r]:\n*\n\n[r]",
        '<p><a href="*">r</a></p>',
      ],
      [
        "a heading over a delimiter row",
        "# ||\n-|-",
        '<h1 id="user-content-">||</h1>\n<p>-|-</p>',
      ],
      [
        "a fence over a delimiter row",
        "```|\n-|-",
        '<pre><code className="language-|">-|-\n</code></pre>',
      ],
      [
        "a lone tag after a table",
        "a|b\n-|-\n<b>",
        "<table>\n<thead>\n<tr>\n<th>a</th>\n<th>b</th>\n</tr>\n</thead>\n</table>\n",
      ],
      [
        "a definition over a heading's underline",
        "[r]:\n-",
        '<h2 id="user-content-r">[r]:</h2>',
      ],
      [
        "a destination with an escaped tab, which is no escape",
        "[p]:\\\t>",
        "<p>[p]:\\\t></p>",
      ],
      [
        "a destination that ends in a backslash",
        "[r]:\\\n[r]",
        '<p><a href="%5C">r</a></p>',
      ],
      [
        "an unclosed fence's last line of spaces",
        "```\na\n  ",
        "<pre><code>a\n  \n</code></pre>",
      ],
    ])("reads %s as the specifications say", (_name, source, html) => {
      expect(read(source)).toBe(html);
    });
  });

  it.each([
    [
      "~~Hi~~ Hello, ~there~ world!",
      "<p><del>Hi</del> Hello, <del>there</del> world!</p>",
    ],
    [
      "This ~~has a\n\nnew paragraph~~.",
      "<p>This ~~has a</p>\n<p>new paragraph~~.</p>",
    ],
    ["This will ~~~not~~~ strike.", "<p>This will ~~~not~~~ strike.</p>"],
    ["~a~~", "<p>~a~~</p>"],
    ["a ~ b ~ c", "<p>a ~ b ~ c</p>"],
  ])(
    "strikes through with one or two tildes, as GFM 6.5 says: %j",
    (source, html) => {
      expect(read(source)).toBe(html);
    },
  );

  it("links no e-mail address whose domain starts with a dot (GFM 6.9)", () => {
    expect(read("a@.c and a@b.c")).toBe(
      '<p>a@.c and <a href="mailto:a@b.c">a@b.c</a></p>',
    );
  });

  describe("raw HTML shown as text", () => {
    /** Read a text unsanitised and write it as compact HTML. */
    const show = (source: string) =>
      toHtml(readMarkdown(source, { sanitize: false }).tree.children);

    it.each([
      ["an indented comment left open", " <!--\n", " <!--\n"],
      [
        "a comment left open in a quote",
        "><!--\n",
        "<blockquote>\n<!--\n</blockquote>",
      ],
      [
        "a comment left open in a list item",
        "- <!--\n",
        "<ul>\n<li>\n<!--\n</li>\n</ul>",
      ],
      ["a comment over a last line of spaces", "<!--\n ", "<!--\n "],
    ])("shows %s as written", (_name, source, html) => {
      expect(show(source)).toBe(html);
    });
  });

  it("keeps a no-break space in a fence's info string, as GitHub does", () => {
    expect(read("~~~ \u00a0\nx\n~~~")).toBe(
      '<pre><code className="language-\u00a0">x\n</code></pre>',
    );
  });

  it.each(["[www.example.com", "[https://example.com", "]www.example.com"])(
    "links no URL right after a bracket: %s",
    (source) => {
      expect(read(source)).toBe(`<p>${source}</p>`);
    },
  );

  describe("footnotes", () => {
    it("reads a label up to 999 characters, with escapes", () => {
      const long = "a".repeat(999);
      expect(read(`x[^${long}]\n\n[^${long}]: y`)).toContain(
        `href="#user-content-fn-${long}"`,
      );
      const longer = "a".repeat(1_000);
      expect(read(`x[^${longer}]\n\n[^${longer}]: y`)).not.toContain(
        "data-footnote",
      );
      expect(read("x[^a\\]b]\n\n[^a\\]b]: y")).toContain(
        'href="#user-content-fn-a%5C%5Db"',
      );
      expect(read("x[^a\\b]\n\n[^a\\b]: y")).toContain(
        'href="#user-content-fn-a%5Cb"',
      );
    });

    it("reads a note's content after a tab, and its indented lines", () => {
      expect(read("x[^1]\n\n[^1]:\ty\n\n\tz")).toContain("<p>y</p>\n<p>z ");
    });

    it("refuses a label with whitespace, a bracket or a line ending", () => {
      for (const label of ["a\tb", "a[b", "a\nb"]) {
        expect(read(`x[^${label}]\n\n[^${label}]: y`)).not.toContain(
          "data-footnote",
        );
      }
    });

    it("reads indented code right after the colon, as a list item does", () => {
      expect(read("x[^1]\n\n[^1]:     code")).toContain("<p>code ");
    });

    it("keeps the first of two notes with one label", () => {
      expect(read("x[^1]\n\n[^1]: first\n\n[^1]: second")).toContain(
        "<p>first ",
      );
      expect(read("x[^1]\n\n[^1]: first\n\n[^1]: second")).not.toContain(
        "second",
      );
    });

    it("moves a reference inside a link's text to just after the link", () => {
      expect(read("[a [^1] b](c)\n\n[^1]: d")).toContain(
        '<a href="c">a  b</a><sup><a href="#user-content-fn-1"',
      );
    });

    it("leaves a reference to an undefined label as text", () => {
      expect(read("x[^nope]")).toBe("<p>x[^nope]</p>");
    });

    it("counts each reference and links back to each", () => {
      expect(read("a[^1] b[^1]\n\n[^1]:\n    ```\n    code\n    ```")).toBe(
        '<p>a<sup><a href="#user-content-fn-1" id="user-content-fnref-1" dataFootnoteRef="true" ariaDescribedBy="footnote-label">1</a></sup> b<sup><a href="#user-content-fn-1" id="user-content-fnref-1-2" dataFootnoteRef="true" ariaDescribedBy="footnote-label">1</a></sup></p>\n<section dataFootnotes="true" className="footnotes"><h2 className="sr-only" id="footnote-label">Footnotes</h2>\n<ol>\n<li id="user-content-fn-1">\n<pre><code>code\n</code></pre>\n<a href="#user-content-fnref-1" dataFootnoteBackref="" ariaLabel="Back to reference 1" className="data-footnote-backref">↩</a>\n \n<a href="#user-content-fnref-1-2" dataFootnoteBackref="" ariaLabel="Back to reference 1-2" className="data-footnote-backref">↩<sup>2</sup></a>\n</li>\n</ol>\n</section>',
      );
    });

    it("ends a note's last paragraph with a space before its back link", () => {
      expect(read("a[^1]\n\n[^1]: *b*")).toContain(
        '<p><em>b</em> <a href="#user-content-fnref-1"',
      );
    });
  });

  describe("admonitions", () => {
    it("reads a quote that opens with markup as a quote", () => {
      expect(read("> *[!NOTE]*\n> a")).toBe(
        "<blockquote>\n<p><em>[!NOTE]</em>\na</p>\n</blockquote>",
      );
    });
  });

  describe("task items", () => {
    it("starts a task item drawn without a paragraph with its checkbox", () => {
      expect(read('- [ ] <Icon icon="a-b" />', ["Icon"])).toBe(
        '<ul className="contains-task-list">\n<li className="task-list-item"><input type="checkbox" checked="false" disabled="true"></input>\n<Icon icon="a-b"></Icon>\n</li>\n</ul>',
      );
    });
  });

  describe("strikethrough", () => {
    it("keeps runs of three or more tildes as text, in a link too", () => {
      expect(read("x ~~~a~~~ [~~~b](c)")).toBe(
        '<p>x ~~~a~~~ <a href="c">~~~b</a></p>',
      );
    });
  });

  describe("images", () => {
    it("describes an image with the text of what it holds", () => {
      expect(read("![a ![b](c) `d` <e> f\ng](h)")).toBe(
        '<p><img src="h" alt="a b d <e> f\ng"></img></p>',
      );
    });
  });

  describe("tags", () => {
    it("folds tags inside emphasis, and reports a tag crossing it", () => {
      expect(
        readMarkdown("*<Link>x</Link>*", { tags: ["Link"] }).errors,
      ).toEqual([]);
      expect(
        readMarkdown("*<Link>x*</Link>", { tags: ["Link"] }).errors,
      ).toEqual([
        {
          line: 1,
          column: 2,
          message:
            "Expected a closing tag for `<Link>` before the end of the paragraph",
        },
        { line: 1, column: 10, message: "Unexpected closing tag `</Link>`" },
      ]);
    });

    it("reports a closing tag for another tag", () => {
      expect(
        readMarkdown("<Tabs>\n\n</Tab>", { tags: ["Tabs", "Tab"] }).errors,
      ).toEqual([
        {
          line: 1,
          column: 1,
          message: "Expected a closing tag for `<Tabs>` before `</Tab>`",
        },
      ]);
    });

    it("places a tag in a heading, a table cell and a blockquote", () => {
      const errors = (source: string) =>
        readMarkdown(source, { tags: [] }).errors;
      expect(errors("# a <Nope/>")).toEqual([]);
      expect(
        readMarkdown("# a\n\n| x |\n|---|\n| b <Nope/> |", { tags: ["Yes"] })
          .errors,
      ).toEqual([
        { line: 5, column: 5, message: "`<Nope>` is not an allowed tag" },
      ]);
      expect(
        readMarkdown("> a\n> b <Nope/>", { tags: ["Yes"] }).errors,
      ).toEqual([
        { line: 2, column: 5, message: "`<Nope>` is not an allowed tag" },
      ]);
      expect(readMarkdown("## <Nope/> #", { tags: ["Yes"] }).errors).toEqual([
        { line: 1, column: 4, message: "`<Nope>` is not an allowed tag" },
      ]);
    });

    it("refuses tags nesting too deep inside a paragraph", () => {
      const source = `${"<Link>".repeat(200)}x${"</Link>".repeat(200)}`;

      expect(readMarkdown(source, { tags: ["Link"] }).errors[0]?.message).toBe(
        "The text nests too deep (the limit is 128 levels)",
      );
    });
  });

  describe("URLs", () => {
    it("removes, when sanitising, a URL whose protocol is spelled in capitals", () => {
      expect(read("[a](HTTPS://example.com)")).toBe("<p><a>a</a></p>");
      expect(
        toHtml(
          readMarkdown("[a](HTTPS://example.com)", { sanitize: false }).tree
            .children,
        ),
      ).toBe('<p><a href="HTTPS://example.com">a</a></p>');
    });

    it("keeps a tag's URL in capitals, which reading accepts, sanitised or not", () => {
      for (const sanitize of [true, false]) {
        expect(
          readMarkdown('<Link href="HTTPS://example.com">a</Link>', {
            tags: ["Link"],
            sanitize,
          }).tree.children[0],
        ).toMatchObject({ properties: { href: "HTTPS://example.com" } });
      }
    });
  });
});
