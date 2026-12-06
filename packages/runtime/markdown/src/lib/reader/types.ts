import type { Token } from "markdown-it";
import type { MarkdownError } from "../readMarkdown/types.js";
import type {
  MarkdownElement,
  MarkdownProperties,
  MarkdownText,
} from "../tree/types.js";

/** A position in the text: a line and a column, both from 1. */
export type Point = {
  readonly line: number;
  readonly column: number;
};

/** An attribute of a lexed tag, at an offset of the text it was lexed from. */
export type LexedAttribute = {
  readonly name: string;
  /** The value: a string, or `true` for a bare attribute. */
  readonly value: string | true;
  /** Why the attribute cannot be kept: a brace value. */
  readonly problem?: string;
  readonly offset: number;
};

/** A tag as the lexer reads it, with offsets into the text it was lexed from. */
export type LexedTag = {
  readonly start: number;
  readonly end: number;
  /** The tag's name, or `null` for a fragment (`<>`). */
  readonly name: string | null;
  readonly closing: boolean;
  readonly selfClosing: boolean;
  readonly attributes: readonly LexedAttribute[];
  /** Problems the tag has whatever its name: spread attributes. */
  readonly problems: readonly { message: string; offset: number }[];
};

/** Raw HTML of the text, kept apart until the tree is finished. */
export type RawNode = {
  readonly type: "raw";
  readonly value: string;
};

/** A tag's opening or closing, before tags are folded into elements. */
export type TagMarker = {
  readonly type: "tag";
  readonly name: string;
  readonly closing: boolean;
  readonly selfClosing: boolean;
  readonly properties: MarkdownProperties;
  readonly at: Point;
  /** Whether its name is refused, which is reported already. */
  readonly refused: boolean;
};

/** An element while the tree is built, which may hold raw HTML. */
export type BuildElement = Omit<MarkdownElement, "children"> & {
  children: BuildNode[];
};

/** A node while the tree is built. */
export type BuildNode = BuildElement | MarkdownText | RawNode | TagMarker;

/** The footnotes of a text, as they are referenced. */
export type FootnoteState = {
  /** Each label's first token and its closing token, by label. */
  readonly definitions: Map<string, { open: number; close: number }>;
  /** Each footnote's closing token, by its opening token. */
  readonly closes: Map<number, number>;
  /** The labels referenced, in the order of their first reference. */
  readonly order: string[];
  /** Each referenced label's place in `order`, by label. */
  readonly indexes: Map<string, number>;
  /** How many times each label is referenced, by label. */
  readonly counts: Map<string, number>;
};

/** What building a tree from the parser's tokens needs and collects. */
export type BuildContext = {
  /** The parser's tokens. */
  readonly tokens: readonly Token[];
  /** Where offsets of the text are. */
  readonly locator: Locator;
  /** The tags the text may use, or `undefined` when it may use none. */
  readonly tags: ReadonlySet<string> | undefined;
  /** How deep the tree may nest. */
  readonly maxDepth: number;
  /** The problems found in tags, in source order. */
  readonly errors: MarkdownError[];
  /** The footnotes. */
  readonly footnotes: FootnoteState;
  /** Decode the escapes and character references of a fence's info. */
  readonly unescape: (value: string) => string;
  /** What every id the reader writes, and every reference to one, starts with. */
  readonly idPrefix: string;
  /** Whether the parser read the text with a line ending added at its end. */
  readonly addedLineEnding: boolean;
  /** Where each element folded from a tag opens in the text. */
  readonly tagPoints: WeakMap<object, Point>;
};

/** Thrown when the text nests deeper than the limit. */
export type TooDeep = {
  readonly tooDeep: true;
  readonly at: Point;
};

/** What lexing a tag of a text needs besides the text. */
export type TagLexing = {
  /** Decode the character references of a quoted attribute value. */
  readonly decode: (value: string) => string;
  /**
   * Where the brace-balanced value that starts at an offset of the text
   * (`{`) ends, or `-1` when its braces never balance.
   */
  readonly findBraceEnd: (offset: number) => number;
};

/** Where offsets of the text, and of its inline content, are. */
export type Locator = {
  /** The line and column of an offset of the whole text. */
  readonly pointAt: (offset: number) => Point;
  /** The line and column of an offset of an inline token's content. */
  readonly pointInInline: (token: Token, offset: number) => Point;
};
