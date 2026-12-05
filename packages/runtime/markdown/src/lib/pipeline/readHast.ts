import type { Root as HastRoot } from "hast";
import { sanitize as sanitizeTree } from "hast-util-sanitize";
import type { Root as MdastRoot } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toHast } from "mdast-util-to-hast";
import type { Pluggable } from "unified";
import {
  DEFAULT_LIMITS,
  findTooDeep,
  type LimitExceeded,
} from "../limits/index.js";
import {
  rehypePreset,
  remarkPreset,
  sanitizedRehypePreset,
} from "../presets/index.js";
import { createTagSchema } from "../schema/index.js";
import { remarkTagSyntax, remarkTags } from "../tags/index.js";
import attachPreset from "./attachPreset.js";
import { TO_HAST_OPTIONS } from "./constants.js";
import deferTransforms from "./deferTransforms.js";
import type { PipelineData, ReadHastOptions, Transformer } from "./types.js";

/** Run transformers over a tree in order, keeping any tree one returns. */
function runTransformers<Tree>(
  tree: Tree,
  transformers: readonly Transformer<Tree>[],
): Tree {
  let current = tree;
  for (const transformer of transformers) {
    current = transformer(current) ?? current;
  }
  return current;
}

/** Attach a remark and a rehype preset once, and return the pipeline. */
function createPipeline(
  remark: readonly Pluggable[],
  rehype: readonly Pluggable[],
): (source: string, maxDepth: number) => HastRoot {
  const data: PipelineData = {};
  const context = { data: () => data };
  const remarkTransformers = attachPreset<MdastRoot>(remark, context);
  const rehypeTransformers = attachPreset<HastRoot>(rehype, context);
  const { extensions, transforms } = deferTransforms(
    /* v8 ignore next -- the GFM preset always registers extensions */
    data.fromMarkdownExtensions ?? [],
  );
  return (source, maxDepth) => {
    const parsed = fromMarkdown(source, {
      extensions: data.micromarkExtensions,
      mdastExtensions: extensions,
    });
    const tooDeep = findTooDeep(parsed, maxDepth);
    if (tooDeep !== undefined) {
      const exceeded: LimitExceeded = {
        limitExceeded: true,
        error: {
          line: tooDeep.line,
          column: tooDeep.column,
          message: `The text nests too deep (the limit is ${maxDepth} levels)`,
        },
      };
      throw exceeded;
    }
    const mdast = runTransformers(
      parsed,
      transforms as Transformer<MdastRoot>[],
    );
    const hast = toHast(
      runTransformers(mdast, remarkTransformers),
      TO_HAST_OPTIONS,
    ) as HastRoot;
    return runTransformers(hast, rehypeTransformers);
  };
}

const readSanitized = createPipeline(remarkPreset, sanitizedRehypePreset);
const readUnsanitized = createPipeline(remarkPreset, rehypePreset);

/**
 * Read a text that may hold tags: the same steps as plain Markdown, with the
 * tag syntax switched on, the tags checked and turned into elements, and the
 * sanitiser letting the allowed tags through.
 */
function readWithTags(
  source: string,
  {
    sanitize,
    tags,
    errors,
    maxDepth,
  }: Required<Omit<ReadHastOptions, "maxDepth">> & { maxDepth: number },
): HastRoot {
  const rehypeSanitizeTags = () => (tree: HastRoot) =>
    sanitizeTree(tree, createTagSchema(tree, tags)) as HastRoot;
  return createPipeline(
    [remarkTagSyntax, ...remarkPreset, [remarkTags, { tags, errors }]],
    sanitize ? [rehypeSanitizeTags, ...rehypePreset] : rehypePreset,
  )(source, maxDepth);
}

/**
 * Read Markdown into its HTML syntax tree with the presets every renderer
 * runs: `remarkPreset`, then the conversion to HTML with raw HTML kept as
 * `raw` nodes, then `rehypePreset`, preceded by the sanitiser when
 * `sanitize` is `true`. With `tags`, the text is read as Markdown with tags,
 * and the problems found in its tags are added to `errors`; the parser
 * throws on a tag it cannot read. A text that nests deeper than `maxDepth`
 * throws `LimitExceeded` before any recursive step runs.
 *
 * The presets are unified plugins, so a unified pipeline (the MDX preset, or
 * one a consumer builds) runs exactly the same steps. Here they are attached
 * without a unified processor, which keeps the processor out of every bundle
 * that only reads.
 */
export default function readHast(
  source: string,
  {
    sanitize,
    tags,
    errors = [],
    maxDepth = DEFAULT_LIMITS.maxDepth,
  }: ReadHastOptions,
): HastRoot {
  if (tags !== undefined && tags.size > 0) {
    return readWithTags(source, { sanitize, tags, errors, maxDepth });
  }
  return sanitize
    ? readSanitized(source, maxDepth)
    : readUnsanitized(source, maxDepth);
}
