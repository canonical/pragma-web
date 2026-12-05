import type { Root as HastRoot } from "hast";
import type { Root as MdastRoot } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toHast } from "mdast-util-to-hast";
import {
  rehypePreset,
  remarkPreset,
  sanitizedRehypePreset,
} from "../presets/index.js";
import attachPreset from "./attachPreset.js";
import { TO_HAST_OPTIONS } from "./constants.js";
import type { PipelineData, Transformer } from "./types.js";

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

/**
 * The parser settings and transformers of one pipeline, attached once.
 */
function createPipeline(rehype: typeof rehypePreset) {
  const data: PipelineData = {};
  const context = { data: () => data };
  const remarkTransformers = attachPreset<MdastRoot>(remarkPreset, context);
  const rehypeTransformers = attachPreset<HastRoot>(rehype, context);
  return (source: string): HastRoot => {
    const mdast = fromMarkdown(source, {
      extensions: data.micromarkExtensions,
      mdastExtensions: data.fromMarkdownExtensions,
    });
    const hast = toHast(
      runTransformers(mdast, remarkTransformers),
      TO_HAST_OPTIONS,
    ) as HastRoot;
    return runTransformers(hast, rehypeTransformers);
  };
}

const readSanitized = createPipeline(sanitizedRehypePreset);
const readUnsanitized = createPipeline(rehypePreset);

/**
 * Read Markdown into its HTML syntax tree with the presets every renderer
 * runs: `remarkPreset`, then the conversion to HTML with raw HTML kept as
 * `raw` nodes, then `rehypePreset`, preceded by the sanitiser when
 * `sanitize` is `true`.
 *
 * The presets are unified plugins, so a unified pipeline (the MDX preset, or
 * one a consumer builds) runs exactly the same steps. Here they are attached
 * without a unified processor, which keeps the processor out of every bundle
 * that only reads.
 */
export default function readHast(source: string, sanitize: boolean): HastRoot {
  return sanitize ? readSanitized(source) : readUnsanitized(source);
}
