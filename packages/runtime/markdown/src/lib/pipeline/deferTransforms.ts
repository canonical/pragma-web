import type {
  Extension as FromMarkdownExtension,
  Transform,
} from "mdast-util-from-markdown";
import type { PipelineData } from "./types.js";

/** Tree-builder extensions with their transforms taken out, and those transforms. */
type Deferred = {
  readonly extensions: FromMarkdownExtension[];
  readonly transforms: Transform[];
};

/**
 * Take the transforms out of the tree builder's extensions, in the order the
 * builder would run them, so they can run after the tree's depth is checked.
 * A transform walks the tree recursively (GFM's autolink literals do), so on
 * a deep enough text it would overflow the stack inside the parser, before
 * any check could refuse the text.
 */
export default function deferTransforms(
  extensions: NonNullable<PipelineData["fromMarkdownExtensions"]>,
): Deferred {
  const deferred: Deferred = { extensions: [], transforms: [] };
  for (const extension of extensions.flat()) {
    const { transforms, ...rest } = extension;
    deferred.extensions.push(rest);
    deferred.transforms.push(...(transforms ?? []));
  }
  return deferred;
}
