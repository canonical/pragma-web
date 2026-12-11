/**
 * Random texts and trees whose attribute names come from a pool of names
 * that are hazardous to whatever draws them: every name an object inherits,
 * the props React treats specially, and the attributes that change what the
 * surrounding page does. A drawer's tests read and draw many of them and
 * check that nothing throws. The generator is seeded, so a failure names the
 * seed that reproduces it.
 */

/** The tags `generateText` and `generateTree` write. */
export const FUZZ_TAGS: readonly string[] = ["Button", "A", "Input", "Callout"];

/**
 * The elements `generateTree` builds, besides the tags: ones a browser
 * keeps where they stand at the top of a document, so a server's HTML for
 * them hydrates.
 */
const FUZZ_ELEMENTS: readonly string[] = [
  "a",
  "p",
  "img",
  "input",
  "code",
  "h2",
  "li",
  "span",
  "div",
];

/**
 * Attribute names a text or a tree may try: every own property of
 * `Object.prototype`, `constructor` and `prototype`, the props React reads
 * itself, and attributes that run code, load a URL or reach outside the
 * drawn element.
 */
export const FUZZ_ATTRIBUTE_NAMES: readonly string[] = [
  ...Object.getOwnPropertyNames(Object.prototype),
  "constructor",
  "prototype",
  "children",
  "key",
  "ref",
  "dangerouslySetInnerHTML",
  "suppressHydrationWarning",
  "suppressContentEditableWarning",
  "style",
  "defaultValue",
  "defaultChecked",
  "innerHTML",
  "innerText",
  "textContent",
  "value",
  "checked",
  "selected",
  "autoFocus",
  "className",
  "class",
  "htmlFor",
  "for",
  "is",
  "node",
  "then",
  "length",
  "onClick",
  "onclick",
  "href",
  "src",
  "srcSet",
  "action",
  "formAction",
  "form",
  "srcDoc",
  "contentEditable",
  "popover",
  "id",
  "name",
  "type",
  "title",
  "data-x",
  "aria-label",
  "dataX",
];

/** Values a text may give an attribute: quoted strings, or bare. */
export const FUZZ_ATTRIBUTE_VALUES: readonly (string | true)[] = [
  "x",
  "",
  "user-content-x",
  "javascript:alert(1)",
  "checkbox",
  "language-js",
  true,
];

/** Values a stored tree may give a property: anything JSON can hold. */
const FUZZ_PROPERTY_VALUES: readonly unknown[] = [
  ...FUZZ_ATTRIBUTE_VALUES,
  false,
  0,
  null,
  ["a", "b"],
  { __html: "<img src=x onerror=alert(1)>" },
  { toString: "x" },
];

/** A source of random numbers in [0, 1). */
export type Random = () => number;

/**
 * Create a seeded source of random numbers (mulberry32), so a run can be
 * repeated from its seed.
 */
export function createRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Pick one item of a list at random. */
function pick<Item>(random: Random, items: readonly Item[]): Item {
  return items[Math.floor(random() * items.length)] as Item;
}

/** Pick one to four distinct attribute names at random. */
function pickNames(random: Random): string[] {
  const count = 1 + Math.floor(random() * 4);
  return [
    ...new Set(
      Array.from({ length: count }, () => pick(random, FUZZ_ATTRIBUTE_NAMES)),
    ),
  ];
}

/**
 * Generate a text holding one of `FUZZ_TAGS` with random attributes, inline
 * or as a block.
 */
export function generateText(random: Random): string {
  const tag = pick(random, FUZZ_TAGS);
  const attributes = pickNames(random)
    .map((name) => {
      const value = pick(random, FUZZ_ATTRIBUTE_VALUES);
      return value === true ? name : `${name}="${value}"`;
    })
    .join(" ");
  const element = `<${tag} ${attributes}>kept</${tag}>`;
  return random() < 0.5 ? `Before ${element} after.` : `${element}\n\n# Next`;
}

/**
 * Generate a stored tree holding one element or tag with random properties,
 * each an own property even when named `__proto__`, as `JSON.parse` makes
 * it.
 */
export function generateTree(random: Random): unknown {
  const properties: Record<string, unknown> = {};
  for (const name of pickNames(random)) {
    Object.defineProperty(properties, name, {
      value: pick(random, FUZZ_PROPERTY_VALUES),
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return {
    type: "root",
    children: [
      {
        type: "element",
        tagName: pick(random, [...FUZZ_ELEMENTS, ...FUZZ_TAGS]),
        properties,
        children: [{ type: "text", value: "kept" }],
      },
    ],
  };
}

/**
 * The pieces `generateMarkdown` strings together: the markers of every
 * block and inline construct the reader knows, in and out of place, with
 * line endings, indentation and plain words between them.
 */
const MARKDOWN_PIECES: readonly string[] = [
  "# ",
  "> ",
  "- ",
  "1. ",
  "- [ ] ",
  "[x] ",
  "```",
  "~~~",
  "    ",
  "\t",
  "|a|b|\n|-|:-:|\n",
  "|",
  "[^1]",
  "[^1]: ",
  "*",
  "**",
  "_",
  "~~",
  "~~~",
  "`",
  "[",
  "](",
  ")",
  "![",
  "<",
  ">",
  "<Callout>",
  "</Callout>",
  '<A href="/x">',
  "</A>",
  "<Input />",
  "<div>",
  "<!--",
  "-->",
  "{",
  "}",
  '"',
  "&amp;",
  "&#",
  "\\",
  "\n",
  "\n\n",
  "  \n",
  "\r\n",
  "\r",
  "www.",
  "https://",
  "@",
  ".",
  "a",
  "b ",
  "[!NOTE]",
  "=",
  "---",
];

/**
 * Generate a text of up to `maxPieces` random Markdown pieces, so reading
 * and drawing can be checked never to throw on texts no one would write.
 */
export function generateMarkdown(random: Random, maxPieces = 200): string {
  const count = Math.floor(random() * maxPieces);
  let text = "";
  for (let index = 0; index < count; index += 1) {
    text += pick(random, MARKDOWN_PIECES);
  }
  return text;
}

/**
 * The elements `generateNesting` nests: every element the reader produces,
 * with the properties a guard keeps on it.
 */
const NESTING_ELEMENTS: readonly (readonly [string, object])[] = [
  ["a", { href: "/a" }],
  ["blockquote", {}],
  ["br", {}],
  ["code", {}],
  ["del", {}],
  ["em", {}],
  ["h1", {}],
  ["h2", {}],
  ["hr", {}],
  ["img", { src: "/i.png", alt: "i" }],
  ["input", { type: "checkbox", checked: true, disabled: true }],
  ["li", {}],
  ["ol", {}],
  ["p", {}],
  ["pre", {}],
  ["section", {}],
  ["strong", {}],
  ["sup", {}],
  ["table", {}],
  ["tbody", {}],
  ["td", {}],
  ["th", {}],
  ["thead", {}],
  ["tr", {}],
  ["ul", {}],
];

/**
 * Generate a stored tree whose elements, every one the reader produces and
 * the tags of `FUZZ_TAGS`, nest at random up to `maxDepth` levels, in and
 * out of place, with text and line endings between them: what a drawer
 * draws of it after `guardTree` must come out of a browser's parser as it
 * went in.
 */
export function generateNesting(random: Random, maxDepth = 6): unknown {
  const build = (depth: number): unknown[] => {
    const count = depth >= maxDepth ? 0 : Math.floor(random() * 4);
    return Array.from({ length: count }, () => {
      const choice = random();
      if (choice < 0.2) {
        return { type: "text", value: pick(random, ["x", "\n", " "]) };
      }
      const [tagName, properties] =
        choice < 0.3
          ? [pick(random, FUZZ_TAGS), {}]
          : pick(random, NESTING_ELEMENTS);
      return {
        type: "element",
        tagName,
        properties: { ...properties },
        children: build(depth + 1),
      };
    });
  };
  return { type: "root", children: build(0) };
}
