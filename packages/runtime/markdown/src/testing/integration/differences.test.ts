import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import { readMarkdown } from "../../lib/readMarkdown/index.js";
import { createRandom, type Random } from "../fuzz.js";
import { readWithUnified } from "./reference.js";

/** Which reading follows the specifications in a class of differences. */
type Follows = "this reader" | "the previous reader" | "neither";

/**
 * A class of texts this reader reads otherwise than the previous one: a
 * pattern a smallest such text matches, which reading follows CommonMark
 * 0.31.2 or GFM (or, where they are silent, GitHub's cmark-gfm), and why.
 * The README's table of differences lists the same classes.
 */
type DifferenceClass = {
  readonly name: string;
  readonly follows: Follows;
  readonly matches: RegExp;
};

/** The containers a line may open with: quotes, list items, notes, indentation. */
const C = String.raw`(?:>[ \t]?|[-*+][ \t]|\d{1,9}[.)][ \t]|\[\^[^\]\n]*\]:[ \t]?|[ \t])*`;

/** The classes, tried in order; the first a smallest text matches names it. */
const CLASSES: readonly DifferenceClass[] = [
  // CommonMark 2.1: a carriage return is a line ending like a line feed;
  // the previous reader kept it in text.
  {
    name: "carriage return line endings",
    follows: "this reader",
    matches: /\r/,
  },
  // CommonMark 4.5 trims an info string of spaces and tabs only; GitHub
  // keeps a no-break space as the language.
  {
    name: "no-break space in a fence's info",
    follows: "this reader",
    matches: /(?:```|~~~)[^\n]* /,
  },
  // GFM 4.10 tables inside quotes whose rows are lazy lines: GitHub reads
  // them otherwise than markdown-it, the previous reader partly as GitHub.
  {
    name: "table in a quote with lazy lines",
    follows: "the previous reader",
    matches: /(?:^|\n)>[^\n]*\n(?:[^>\n][^\n]*\n)*>?[ \t>]*:?-+:?[ \t]*\|/,
  },
  // GFM 4.10: a row is cells separated by pipes, so a one-cell header needs
  // none; markdown-it requires one.
  {
    name: "table header with no pipe",
    follows: "the previous reader",
    matches: new RegExp(
      String.raw`(?:^|\n)${C}[^|\n]*\n${C}(?:\|[ \t]*:?-+|:?-+[ \t]*\|)`,
    ),
  },
  // CommonMark 5.2: only an empty item that would interrupt a paragraph is
  // refused; one opening a quote, an item or a note, or after code, is not.
  {
    name: "empty list item opening a container",
    follows: "this reader",
    matches: new RegExp(String.raw`\n${C}(?:[-*+]|\d{1,9}[.)])[ \t]*$`),
  },
  // CommonMark 5.3: blank lines do not end a list; markdown-it ends one
  // after an empty item and two blank lines.
  {
    name: "empty list item before two blank lines",
    follows: "the previous reader",
    matches: /(?:^|\n)[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]*\n[ \t]*\n[ \t]*\n/,
  },
  // CommonMark 4.4: blank lines after an indented code block are not part
  // of it, even when they hold spaces.
  {
    name: "blank lines after indented code",
    follows: "this reader",
    matches: new RegExp(
      String.raw`^${C}(?: {4}|\t)[^\n]*(?:\n(?:>[ \t]?)*[ \t]*)+$`,
    ),
  },
  // CommonMark 4.4 and 5.1: lines indented as code after an empty quote are
  // one code block, as GitHub reads them.
  {
    name: "indented code after an empty quote",
    follows: "this reader",
    matches: /(?:^|\n)>+[ \t]*\n(?:>[ \t]?)*(?: {4}|\t)/,
  },
  // GFM 5.3 lets the check hold any whitespace, a tab too, in the item's
  // first paragraph; GitHub and the previous reader read neither case.
  {
    name: "task item check holding a tab, or on a later line",
    follows: "this reader",
    matches: /\[\t\]|(?:[-*+]|\d{1,9}[.)])[ \t]*\n[ \t]+\[[ xX]\]/,
  },
  // CommonMark 2.2: a tab after a container marker counts the columns left;
  // markdown-it keeps the tab, or counts it whole.
  {
    name: "partial tab in a container",
    follows: "the previous reader",
    matches: /(?:^|\n)[ ]{0,3}(?:>[ \t]*)*(?:>|[-*+]|\d{1,9}[.)])[ ]?\t/,
  },
  // A no-break space is not whitespace (CommonMark 2.1), so a line holding
  // one is a table row; markdown-it trims it away.
  {
    name: "no-break space line after a table",
    follows: "the previous reader",
    matches: /-\|[^\n]*\n /,
  },
  // CommonMark 6.7: two spaces before a line ending make a hard break,
  // whatever precedes them.
  {
    name: "hard line break after a tab",
    follows: "this reader",
    matches: /\t +\n/,
  },
  // CommonMark 4.5: an unclosed fence holds every line to the end of its
  // container, blank ones included.
  {
    name: "unclosed fence over blank lines",
    follows: "this reader",
    matches: /^(?:>[ \t]?)*[ \t]*(?:```|~~~)[^\n]*\n(?:[> \t]*\n)*[> \t]*$/,
  },
  // CommonMark 4.4: consecutive indented lines after a container are one
  // code block, as GitHub reads them.
  {
    name: "indented code lines after a container",
    follows: "this reader",
    matches:
      /(?:>|```|~~~|[-*+]|\d{1,9}[.)])[ \t]*\n(?:[ \t]*\n)*(?:>[ \t]?)*(?: {4}|\t)[^\n]*\n(?:>[ \t]?)*(?: {4}|\t)/,
  },
  // CommonMark 5.1 and 5.2: a line indented as code after a container's
  // paragraph is a lazy continuation line; markdown-it ends the container.
  {
    name: "line indented as code, lazy after a container's paragraph",
    follows: "the previous reader",
    matches: /(?:^|\n)(?:>>|[ \t]*\d{1,9}[.)][ \t])[^\n]*\S[^\n]*\n {4}/,
  },
  // A lone surrogate is neither punctuation nor whitespace (CommonMark
  // 6.2), so it does not let `_` open emphasis; markdown-it lets it.
  {
    name: "unpaired surrogate",
    follows: "the previous reader",
    matches: /[\ud800-\udfff]/,
  },
  // CommonMark 4.6: a lone tag (type 7) cannot interrupt a paragraph, so it
  // is a lazy line; GitHub and the previous reader end the container.
  {
    name: "HTML line after a container's paragraph",
    follows: "this reader",
    matches: /\n<\/?[A-Za-z][A-Za-z0-9-]*>$/,
  },
  // CommonMark 4.6: an HTML block left open ends with its container;
  // where its last line ending goes differs between all three readers.
  {
    name: "HTML block left open in a container",
    follows: "neither",
    matches: new RegExp(String.raw`(?:^|\n)${C}(?:>|[-*+]|\d{1,9}[.)])[ \t]*<`),
  },
  // CommonMark 4.8: a paragraph's lines lose their indentation, inside raw
  // HTML too; markdown-it keeps it.
  {
    name: "indentation in raw HTML over lines",
    follows: "the previous reader",
    matches: /<[A-Za-z!?][^>\n]*\n[ \t]/,
  },
  // CommonMark 6.6: `<??>` is a processing instruction; markdown-it reads
  // it as text after a comment opener that never closes.
  {
    name: "processing instruction after an unclosed comment",
    follows: "the previous reader",
    matches: /<!--[^>]*<[?!]|<\?\?>/,
  },
  // CommonMark 4.7: the lines after a definition that continue its
  // paragraph stay in it; markdown-it ends the paragraph at the definition.
  {
    name: "lines after a link reference definition",
    follows: "the previous reader",
    matches: /\[[^\]\n]+\]:[^\n]*\n/,
  },
  // GFM 6.9 is silent on escapes and character references in a literal;
  // GitHub and the previous reader keep the source, this reader decodes it
  // first (CommonMark 2.4, 2.5).
  {
    name: "escape or character reference in an autolink literal",
    follows: "neither",
    matches: /(?:www\.|:\/\/)[^\s]*[\\&]/,
  },
  // GFM 6.9: a literal's path runs to whitespace; markdown-it reads links,
  // emphasis, code and footnote references before literals are found.
  {
    name: "inline markup in an autolink literal's path",
    follows: "the previous reader",
    matches: /(?:www\.|:\/\/)[^\s]*[[*_`~]/,
  },
  // GFM 6.9: a literal follows only whitespace, `*`, `_`, `~` or `(`.
  {
    name: "autolink literal after a bracket",
    follows: "this reader",
    matches: /[[\]](?:www\.|https?:\/\/)/,
  },
  // Inside an open `[`, the previous reader links nothing, GitHub only
  // e-mail addresses, this reader both after a space.
  {
    name: "autolink literal inside an open bracket",
    follows: "neither",
    matches: /\[[^\]]*(?:www\.|:\/\/|@)/,
  },
  // GFM 6.9 allows no literal after `>` or a backtick; both readers find
  // one in some of these, differently.
  {
    name: "autolink literal after raw HTML or code",
    follows: "neither",
    matches: /[>`]www\./,
  },
  // CommonMark 4.8: a paragraph's lines lose their indentation before its
  // inlines are read, a lazy line's too, so a code span over it holds none;
  // GitHub and the previous reader keep it.
  {
    name: "code span over a lazy line",
    follows: "this reader",
    matches: /`[^`\n]*\n[ \t]+[^\n]*`/,
  },
  // CommonMark 6.2's rules for runs of `*` and `_` (the rule of three,
  // an escaped first delimiter): markdown-it and GitHub read them alike.
  {
    name: "emphasis delimiter runs",
    follows: "this reader",
    matches: /^[^\n]*(?:\*\*|\*_|_\*)[^\n]*$/,
  },
  // CommonMark 6.1: a code span holding only a line ending holds a space.
  {
    name: "code span holding only a line ending",
    follows: "this reader",
    matches: /``?\n``?|`` ?\n? ?``/,
  },
  // GFM 5.3 is silent on a check alone on its line: GitHub reads no task
  // there; both readers do, with different whitespace after it.
  {
    name: "task item check before a line ending",
    follows: "neither",
    matches: /\[[ xX]\][ \t]*\n/,
  },
  // CommonMark 5.3: a list whose items no blank line separates is tight,
  // blank quote lines after it included; GitHub reads it so.
  {
    name: "list item before a quote's blank lines",
    follows: "this reader",
    matches:
      /(?:^|\n)(?:>[ \t]*)+(?:[-*+]|\d{1,9}[.)])[^\n]*(?:\n(?:>[ \t]*)+)+$/,
  },
  // CommonMark 5.2: a paragraph after a nested empty item, in a loose item;
  // GitHub reads it so.
  {
    name: "paragraph after a nested empty item",
    follows: "this reader",
    matches: /(?:[-*+]|\d{1,9}[.)])[ \t]+(?:[-*+]|\d{1,9}[.)])[ \t]*\n/,
  },
  // An unclosed fence in a list item over blank lines: GitHub keeps the
  // item's indentation, this reader the line endings, the previous reader
  // neither.
  {
    name: "unclosed fence in a list item over blank lines",
    follows: "neither",
    matches: /(?:[-*+]|\d{1,9}[.)])[ \t]+(?:```|~~~)[^\n]*\n(?:[ \t]*\n)+/,
  },
  // CommonMark 4.6: a lone tag starts an HTML block only when nothing but
  // spaces or tabs follows it; markdown-it takes a no-break space for one.
  {
    name: "no-break space after a lone tag",
    follows: "the previous reader",
    matches: /<\/?[A-Za-z][^>\n]*>[ \t]*\u00a0/,
  },
  // GFM 6.9: every part of an address's domain holds a character, so
  // `a@.f` is no address; the previous reader linked it.
  {
    name: "e-mail domain with an empty part",
    follows: "this reader",
    matches: /@\./,
  },
  // GFM 4.10: a table after a list item that holds one, outside the item,
  // is a table of its own; GitHub reads it so.
  {
    name: "table after a table in a list item",
    follows: "this reader",
    matches: /(?:[-*+]|\d{1,9}[.)])[ \t][^\n]*\|[\s\S]*\n\|[^\n]*\n:?-+:?\|/,
  },
];

/** The containers the generator nests each construct in. */
const CONTAINERS: readonly string[] = [
  "",
  "> ",
  ">",
  "- ",
  "* ",
  "1. ",
  "2) ",
  "-\t",
  ">\t",
  "> > ",
  "- > ",
  "> - ",
  "  ",
  "\t",
  "[^n]: ",
  "1. > ",
  "> 1. ",
  "- - ",
  "[^n]: > ",
  "\t> ",
];

/** Inline constructs, with Unicode, entities, escapes and raw HTML. */
const INLINES: readonly string[] = [
  "a",
  "foo bar",
  "*a*",
  "**a**",
  "~~a~~",
  "~a~",
  "`c`",
  "``",
  "[l](/u)",
  "[l][r]",
  "![i](/s.png)",
  "www.example.com",
  "https://a.b/c",
  "a@b.co",
  "[www.x.com",
  "[a@b.co",
  "www.\\[",
  "a\\*b",
  "&amp;",
  "&#58;",
  "é",
  "😀",
  " ",
  "a  ",
  "a\\",
  "<b>",
  "<!-- c -->",
  "[^n]",
  "[ ]",
  "|",
  "_a_",
];

/** Block constructs around an inline one. */
const BLOCKS: readonly ((inline: string) => string)[] = [
  (x) => x,
  (x) => `# ${x}`,
  (x) => `${x}\n===`,
  (x) => `${x}\n---`,
  (x) => `\`\`\`\n${x}\n\`\`\``,
  (x) => `\`\`\`js a\n${x}`,
  (x) => `~~~  \n${x}`,
  (x) => `    ${x}`,
  () => "***",
  (x) => `| a | ${x} |\n|---|:-:|\n| ${x} | b |`,
  (x) => `${x}\n-|`,
  (x) => `[r]: /u\n${x}`,
  (x) => `[r]:\n${x}`,
  (x) => `<div>\n${x}\n</div>`,
  (x) => `<!--\n${x}`,
  (x) => `<b>\n${x}`,
  (x) => `> [!NOTE]\n${x}`,
  (x) => `- [ ] ${x}`,
  (x) => `- [x]\t${x}`,
  (x) => `${x}[^n]\n\n[^n]: note`,
  () => "-",
  () => "1.",
  () => "2)",
  (x) => `${x}\n\n\n-`,
];

/** Lines that may follow a construct, to end or continue it. */
const FOLLOWS: readonly string[] = [
  "",
  "\nx",
  "\n\t> y",
  "\n>",
  "\n-",
  "\n0.",
  "\n  ",
  "\n\t",
  "\n\n- z",
  "\n<b>",
  "\n\t\tz",
  "\n> |\n-|",
];

/** Pick one item of a list at random. */
function pick<Item>(random: Random, items: readonly Item[]): Item {
  return items[Math.floor(random() * items.length)] as Item;
}

/**
 * Every block construct in every container, each `count` times with a
 * random inline construct and following line, its later lines lazy now and
 * then, and its line endings CRLF now and then.
 */
function generateDocuments(seed: number, count: number): string[] {
  const random = createRandom(seed);
  const documents: string[] = [];
  for (const container of CONTAINERS) {
    for (const block of BLOCKS) {
      for (let run = 0; run < count; run += 1) {
        const lazy = random() < 0.3;
        const lines = (block(pick(random, INLINES)) + pick(random, FOLLOWS))
          .split("\n")
          .map((line, index) =>
            index === 0 || !lazy ? container + line : line,
          );
        const text = lines.join("\n");
        documents.push(random() < 0.15 ? text.replace(/\n/g, "\r\n") : text);
      }
    }
  }
  return documents;
}

/**
 * Random documents of nested blocks: up to three levels of quotes, list
 * items (bullets, ordered, tasks, tabs) and footnote definitions around the
 * block constructs, each holding runs of inline constructs, with CRLF and
 * tabs now and then, as a reviewer's generator built them.
 */
function generateNested(seed: number, count: number): string[] {
  const random = createRandom(seed);
  const inline = () =>
    Array.from(
      { length: 1 + Math.floor(random() * 6) },
      () => pick(random, INLINES) + (random() < 0.4 ? " " : ""),
    ).join("");
  const paragraph = () =>
    Array.from({ length: 1 + Math.floor(random() * 3) }, inline).join(
      pick(random, ["\n", "\n", "  \n", "\\\n"]),
    );
  const blocks = (depth: number): string =>
    Array.from({ length: 1 + Math.floor(random() * 3) }, () =>
      block(depth),
    ).join(pick(random, ["\n\n", "\n", "\n\n\n"]));
  const block = (depth: number): string => {
    const choice = random();
    if (depth < 3 && choice < 0.12) {
      return blocks(depth + 1)
        .split("\n")
        .map((line) => (random() < 0.1 ? "" : "> ") + line)
        .join("\n");
    }
    if (depth < 3 && choice < 0.24) {
      const marker = pick(random, [
        "- ",
        "* ",
        "1. ",
        "2) ",
        "- [ ] ",
        "- [x] ",
        "-\t",
        "10. ",
      ]);
      const indent = " ".repeat(marker.replace("\t", "  ").length);
      return Array.from(
        { length: 1 + Math.floor(random() * 3) },
        () =>
          marker +
          blocks(depth + 1)
            .split("\n")
            .join(`\n${indent}`),
      ).join(pick(random, ["\n", "\n\n"]));
    }
    if (depth < 3 && choice < 0.28) {
      return `[^n]: ${blocks(depth + 1)
        .split("\n")
        .join("\n    ")}`;
    }
    return pick(random, BLOCKS)(paragraph());
  };
  return Array.from({ length: count }, () => {
    let text = blocks(0);
    if (random() < 0.3) {
      text += "\n\n[^n]: nn\n[r]: /ref";
    }
    if (random() < 0.1) {
      text = text.replace(/\n/g, "\r\n");
    }
    if (random() < 0.1) {
      text = text.replace(/ /g, "\t");
    }
    return text;
  });
}

/** Tell whether this reader and the previous one read a text differently. */
function differs(source: string): boolean {
  return [true, false].some(
    (sanitize) =>
      !isDeepStrictEqual(
        JSON.parse(JSON.stringify(readMarkdown(source, { sanitize }).tree)),
        JSON.parse(
          JSON.stringify(readWithUnified(source, sanitize)),
          (_key, value: unknown) =>
            typeof value === "string" ? value.replace(/\r\n?/g, "\n") : value,
        ),
      ),
  );
}

/**
 * Shorten a text that reads differently to one from which no character, or
 * run of characters, can be taken out and still read differently.
 */
function minimize(source: string): string {
  let current = source;
  let changed = true;
  while (changed) {
    changed = false;
    for (let size = current.length >> 1 || 1; size >= 1; size >>= 1) {
      let at = 0;
      while (at + size <= current.length) {
        const shorter = current.slice(0, at) + current.slice(at + size);
        if (shorter.length > 0 && differs(shorter)) {
          current = shorter;
          changed = true;
        } else {
          at += size;
        }
      }
    }
  }
  return current;
}

/** Name the class of a smallest text that reads differently, if any. */
function classify(smallest: string): string | undefined {
  return CLASSES.find((entry, index) =>
    entry.matches.test(
      index === 0 ? smallest : smallest.replace(/\r\n?/g, "\n"),
    ),
  )?.name;
}

describe("differences from the previous reader", () => {
  it("names every class of difference over every construct in every container", () => {
    const unnamed = new Set<string>();
    const counts: Record<string, number> = {};
    for (const source of [
      ...[1, 2].flatMap((seed) => generateDocuments(seed, 4)),
      ...generateNested(3, 3_000),
    ]) {
      if (differs(source)) {
        const smallest = minimize(source);
        const name = classify(smallest);
        if (name === undefined) {
          unnamed.add(smallest);
        } else {
          counts[name] = (counts[name] ?? 0) + 1;
        }
      }
    }

    expect([...unnamed]).toEqual([]);
    expect(Object.keys(counts).length).toBeGreaterThan(8);
  }, 600_000);

  it("names each class once, with which reading follows the specifications", () => {
    expect(new Set(CLASSES.map((entry) => entry.name)).size).toBe(
      CLASSES.length,
    );
  });
});
