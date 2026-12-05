import type { Extension as FromMarkdownExtension } from "mdast-util-from-markdown";
import type { Extension as MicromarkExtension } from "micromark-util-types";
import type { MarkdownError } from "../readMarkdown/types.js";

/**
 * The data the presets' plugins keep on a processor: the syntax extensions
 * the Markdown parser runs and the extensions that build its tree.
 */
export type PipelineData = {
  micromarkExtensions?: MicromarkExtension[];
  fromMarkdownExtensions?: (FromMarkdownExtension | FromMarkdownExtension[])[];
};

/** The part of a unified processor the presets' plugins use: its data. */
export type PluginContext = {
  readonly data: () => PipelineData;
};

/** A transformer a plugin returns: it changes a tree, or returns a new one. */
export type Transformer<Tree> = (tree: Tree) => Tree | undefined;

/** A plugin of the presets, called with its options. */
export type PresetPlugin<Tree> = (
  this: PluginContext,
  options?: unknown,
) => Transformer<Tree> | undefined;

/** Options of `readHast`. */
export type ReadHastOptions = {
  /** Whether to sanitise the tree. */
  readonly sanitize: boolean;
  /** The tags the text may use; none means plain Markdown. */
  readonly tags?: ReadonlySet<string>;
  /** Where the problems found in tags are reported. */
  readonly errors?: MarkdownError[];
  /** How deep the Markdown syntax tree may nest. */
  readonly maxDepth?: number;
};
