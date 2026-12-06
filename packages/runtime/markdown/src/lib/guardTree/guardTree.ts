import { findTagAttributeProblem } from "../attributes/index.js";
import {
  type ContentRule,
  ELEMENT_CONTENT,
  ELEMENT_EXCLUSIONS,
  filterElementProperties,
  TAG_KIND_ELEMENTS,
} from "../elements/index.js";
import toIdPrefix from "../headings/toIdPrefix.js";
import { DEFAULT_LIMITS } from "../limits/constants.js";
import isTagName from "../tags/isTagName.js";
import listTagNames from "../tags/listTagNames.js";
import type { TagKinds } from "../tags/types.js";
import type {
  MarkdownContent,
  MarkdownProperties,
  MarkdownRoot,
} from "../tree/types.js";
import { toLinkSchemes } from "../urls/index.js";
import {
  KNOWN_ELEMENTS,
  REQUIRED_PROPERTIES,
  VOID_ELEMENTS,
} from "./constants.js";
import type { GuardLimit, GuardTreeOptions } from "./types.js";

type UnknownRecord = { readonly [key: string]: unknown };

/** Tell whether a value is a non-null object, so its fields can be read. */
function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

/**
 * Keep a tag's attributes that a text could have written and
 * `findTagAttributeProblem` accepts: quoted strings and bare attributes.
 */
function filterTagAttributes(properties: UnknownRecord): MarkdownProperties {
  const result: MarkdownProperties = {};
  for (const [name, value] of Object.entries(properties)) {
    if (
      (typeof value === "string" || value === true) &&
      findTagAttributeProblem(name, value) === undefined
    ) {
      result[name] = value;
    }
  }
  return result;
}

/**
 * Keep the properties an element of this tag may carry: on a tag, what a
 * text could have written; on an HTML element, what the reader produces.
 */
function guardProperties(
  tagName: string,
  properties: unknown,
  state: GuardState,
): MarkdownProperties {
  if (!isRecord(properties)) {
    return {};
  }
  return isTagName(tagName)
    ? filterTagAttributes(properties)
    : filterElementProperties(tagName, properties, state);
}

/**
 * Keep the one piece of data the reader puts on an element: the meta string
 * of a fenced block's `code` (`title="a.ts"` after ```` ```ts ````), which a
 * drawer's component may read from `node` and never draws as an attribute.
 */
function guardData(
  tagName: string,
  data: unknown,
): { data?: { meta: string } } {
  return tagName === "code" && isRecord(data) && typeof data.meta === "string"
    ? { data: { meta: data.meta } }
    : {};
}

/** Tell whether an element keeps the properties it must have to be drawn. */
function hasRequiredProperties(
  tagName: string,
  properties: MarkdownProperties,
): boolean {
  const required = Object.hasOwn(REQUIRED_PROPERTIES, tagName)
    ? REQUIRED_PROPERTIES[tagName]
    : undefined;
  return (
    required === undefined ||
    Object.entries(required).every(
      ([name, value]) => properties[name] === value,
    )
  );
}

/** The elements excluded below an element: its ancestors' and its own. */
function addExclusions(
  excluded: readonly string[],
  tagName: string,
): readonly string[] {
  const own = Object.hasOwn(ELEMENT_EXCLUSIONS, tagName)
    ? ELEMENT_EXCLUSIONS[tagName]
    : undefined;
  return own === undefined ? excluded : [...excluded, ...own];
}

/**
 * The kind each declared tag is, by tag name: an entry with no kind, or for
 * a name that is not a tag's, declares nothing; a kind that does not exist
 * throws a `TypeError`.
 */
function toKinds(tagKinds: TagKinds): ReadonlyMap<string, string> {
  const kinds = new Map<string, string>();
  for (const [tag, kind] of Object.entries(tagKinds)) {
    if (kind !== undefined && !Object.hasOwn(TAG_KIND_ELEMENTS, kind)) {
      throw new TypeError(
        `\`${String(kind)}\` is not a tag kind: use block, inline or interactive`,
      );
    }
    if (kind !== undefined && isTagName(tag)) {
      kinds.set(tag, kind);
    }
  }
  return kinds;
}

/** What guarding the whole tree tracks. */
type GuardWalk = {
  /** The node objects met so far: one met again is refused. */
  readonly seen: WeakSet<object>;
  /** How many more nodes may be met. */
  nodesLeft: number;
  /** The first limit met, if any: what was refused past it. */
  met?: GuardLimit;
  /** Called with each declared tag unwrapped for its kind, if any. */
  readonly onMisplaced?: (node: object, kind: string) => void;
};

/** What guarding one level of the tree needs to know. */
type GuardState = {
  readonly tagNames: ReadonlySet<string>;
  readonly depthLeft: number;
  /**
   * The element whose content is being guarded, or `root`: what may sit
   * here is `ELEMENT_CONTENT[context]`.
   */
  readonly context: string;
  /** The elements no ancestor lets sit here, by `ELEMENT_EXCLUSIONS`. */
  readonly excluded: readonly string[];
  /** What every id of an HTML element must start with. */
  readonly idPrefix: string;
  /** The extra schemes a link's `href` may use. */
  readonly linkSchemes: ReadonlySet<string>;
  /** The element whose rules each declared tag follows, by tag name. */
  readonly standIns: ReadonlyMap<string, string>;
  /** The kind each declared tag is, by tag name. */
  readonly kinds: ReadonlyMap<string, string>;
  readonly walk: GuardWalk;
};

/** Tell whether text is only whitespace. */
function isWhitespace(value: string): boolean {
  return /^[\t\n\f\r ]*$/.test(value);
}

/**
 * Guard a list of children against what may sit in `state.context`,
 * dropping the ones that are refused and unwrapping the ones out of place.
 */
function guardChildren(
  children: unknown,
  state: GuardState,
): MarkdownContent[] {
  if (!Array.isArray(children)) {
    return [];
  }
  if (state.depthLeft <= 0) {
    if (children.length > 0) {
      state.walk.met ??= "maxDepth";
    }
    return [];
  }
  const inner = { ...state, depthLeft: state.depthLeft - 1 };
  return children.flatMap((child) => guardNode(child, inner));
}

/**
 * Guard one node: a text node or an element that is allowed here, rebuilt
 * from plain values; the guarded content of a known element that may not
 * sit here, in its place; or nothing when it is refused.
 */
function guardNode(node: unknown, state: GuardState): MarkdownContent[] {
  const { walk } = state;
  if (walk.nodesLeft <= 0) {
    walk.met ??= "maxNodes";
    return [];
  }
  if (!isRecord(node)) {
    return [];
  }
  if (walk.seen.has(node)) {
    walk.met ??= "sharedNode";
    return [];
  }
  walk.seen.add(node);
  walk.nodesLeft -= 1;
  // The context is `root` or an element some entry lets hold content, and
  // every such element has an entry of its own.
  const content = ELEMENT_CONTENT[state.context] as ContentRule;
  if (node.type === "text") {
    return typeof node.value === "string" &&
      (content.text || (content.whitespace && isWhitespace(node.value)))
      ? [{ type: "text", value: node.value }]
      : [];
  }
  const { tagName } = node;
  if (
    node.type !== "element" ||
    typeof tagName !== "string" ||
    !(KNOWN_ELEMENTS.has(tagName) || state.tagNames.has(tagName))
  ) {
    return [];
  }
  // A tag, or an element only the components map knows, is drawn by a
  // component: it may sit wherever text may, and what it holds is checked
  // as if it were not there.
  // A tag of a declared kind follows the rules of the element of its kind.
  const drawnByComponent = !KNOWN_ELEMENTS.has(tagName) || isTagName(tagName);
  const rules = drawnByComponent ? state.standIns.get(tagName) : tagName;
  const allowed =
    rules === undefined
      ? content.text
      : content.elements.includes(rules) && !state.excluded.includes(rules);
  const properties = guardProperties(tagName, node.properties, state);
  if (!allowed && drawnByComponent && rules !== undefined) {
    walk.onMisplaced?.(node, state.kinds.get(tagName) as string);
  }
  if (!allowed || !hasRequiredProperties(tagName, properties)) {
    return VOID_ELEMENTS.has(tagName)
      ? []
      : guardChildren(node.children, state);
  }
  return [
    {
      type: "element",
      tagName,
      properties,
      children: VOID_ELEMENTS.has(tagName)
        ? []
        : guardChildren(node.children, {
            ...state,
            context: rules ?? state.context,
            excluded:
              rules === undefined
                ? state.excluded
                : addExclusions(state.excluded, rules),
          }),
      ...guardData(tagName, node.data),
    },
  ];
}

/**
 * Rebuild an untrusted HTML syntax tree from what is safe to draw, leaving
 * the input unchanged. Every drawer applies it before drawing a tree, so
 * drawers for different frameworks agree on what is drawn, and a tree read
 * back from storage can be drawn as it is. It needs no framework to hold:
 * what it returns is safe to write into a page as it is.
 *
 * Kept: text, and elements that are in `KNOWN_ELEMENTS` or named in
 * `tagNames`; a tag (a name that starts with a capital letter) with no entry
 * there is refused, so a drawer never draws it as a bare element. Refused,
 * with everything inside them: any other element, any other kind of node
 * (raw HTML, comments, MDX nodes), and anything deeper than `maxDepth`. A
 * void element (`img`, `br`, …) keeps no children.
 *
 * What sits inside each element follows `ELEMENT_CONTENT`, the placements
 * the reader produces, and `ELEMENT_EXCLUSIONS`, what may not sit anywhere
 * below an element (a link or a checkbox below a link), so a browser keeps
 * the markup where it is drawn: a known element out of place (a paragraph
 * in a paragraph, a link in a link, a row outside a table) is unwrapped,
 * its content guarded in its place; text where only parts of a list or
 * table may sit is dropped. A tag sits wherever text may, and its content
 * is checked as if it were not there.
 *
 * A node object met a second time, as in a tree whose nodes are shared
 * (`structuredClone` keeps sharing, JSON cannot hold it), is refused, and
 * so is every node past `maxNodes`, so guarding takes time linear in the
 * tree's distinct nodes and draws no more than a text could produce.
 *
 * An `input` is drawn only as the reader draws it, a disabled checkbox
 * (`REQUIRED_PROPERTIES`); any other is dropped.
 *
 * On an HTML element, kept: only the properties `ELEMENT_PROPERTIES` lists
 * for its tag, with the values the reader gives them, a URL removed when its
 * protocol is not safe, and an id only when it starts with `idPrefix`; an
 * element it does not list keeps none. On a tag,
 * kept: only attributes `findTagAttributeProblem` accepts, with a string or
 * `true` value; the others are dropped. A `code` element keeps its meta
 * string, and any other data and positions are dropped. Anything that is not
 * a root yields an empty root.
 *
 * Every tree `readMarkdown` returns, sanitised or not, comes back unchanged.
 *
 * `import { guardTree } from "@canonical/markdown-core/draw";`
 */
export default function guardTree(
  tree: unknown,
  options: GuardTreeOptions = {},
): MarkdownRoot {
  return guardTreeWith(tree, options);
}

/**
 * Guard a tree as `guardTree` does, calling `onMisplaced` with each declared
 * tag it unwraps for its kind: the reader reports those as errors.
 */
export function guardTreeWith(
  tree: unknown,
  {
    tagNames = [],
    limits = {},
    maxDepth = (limits.maxDepth ?? DEFAULT_LIMITS.maxDepth) * 2,
    maxNodes = (limits.maxLength ?? DEFAULT_LIMITS.maxLength) * 4,
    idPrefix,
    linkSchemes,
    tagKinds = {},
    onLimit,
  }: GuardTreeOptions = {},
  onMisplaced?: (node: object, kind: string) => void,
): MarkdownRoot {
  const walk: GuardWalk = {
    seen: new WeakSet(),
    nodesLeft: maxNodes,
    onMisplaced,
  };
  const kinds = toKinds(tagKinds);
  const standIns = new Map(
    [...kinds].map(([tag, kind]) => [tag, TAG_KIND_ELEMENTS[kind] as string]),
  );
  const prefix = toIdPrefix(idPrefix);
  const schemes = toLinkSchemes(linkSchemes);
  const root: MarkdownRoot = {
    type: "root",
    children:
      isRecord(tree) && tree.type === "root"
        ? guardChildren(tree.children, {
            tagNames: new Set(listTagNames(tagNames)),
            depthLeft: maxDepth,
            context: "root",
            excluded: [],
            idPrefix: prefix,
            linkSchemes: schemes,
            standIns,
            kinds,
            walk,
          })
        : [],
  };
  if (walk.met !== undefined) {
    onLimit?.(walk.met);
  }
  return root;
}
